"""The session plan: which trophies fit in one sitting, in which order, with the trick for each."""

import copy
import json
from datetime import date
from typing import Any, cast

from . import llm, method, odds
from .schemas import GameContext, PlanHistory, PlanJourney, Trophy, shown_progress

SCHEMA: dict[str, Any] = {
    'type': 'object',
    'additionalProperties': False,
    'required': ['summary', 'steps', 'totalMinutes', 'warnings', 'ifTimeLeft'],
    'properties': {
        'summary': {
            'type': 'string',
            'description': 'What this session achieves, pt-BR, at most 12 words',
        },
        'steps': {
            'type': 'array',
            'description': (
                'Trophies earned this session, in the order to play them; '
                'each trophy in one step only'
            ),
            'items': {
                'type': 'object',
                'additionalProperties': False,
                'required': [
                    'trophy',
                    'minutes',
                    'how',
                    'why',
                    'trick',
                    'flexible',
                    'earns',
                    'core',
                ],
                'properties': {
                    'trophy': {
                        'type': 'string',
                        'description': 'Exact pt-BR trophy name from the missing list',
                    },
                    'minutes': {
                        'type': 'number',
                        'description': 'Realistic minutes for this player, from where they are',
                    },
                    'how': {
                        'type': 'string',
                        'description': (
                            'What to do, pt-BR, at most 2 sentences and 40 words, with the '
                            'collectibles of this stretch that count toward other trophies'
                        ),
                    },
                    'why': {'type': 'string', 'description': 'Why now, pt-BR, at most 8 words'},
                    'trick': {
                        'type': ['string', 'null'],
                        'description': (
                            'A known trick from the guide that applies, at most 25 words, or '
                            'null. Never a rewording of how: null when the guide has nothing more'
                        ),
                    },
                    'earns': {
                        'type': 'boolean',
                        'description': (
                            'true if the trophy pops during this session once the step is done; '
                            'false if the step only moves it forward (a few items of a collectible '
                            'total, part of a counter)'
                        ),
                    },
                    'core': {
                        'type': 'boolean',
                        'description': (
                            'true for the 2 or 3 steps the session is for (1 in a session of up '
                            'to 30 minutes), which come first; false for an extra, done only if '
                            'time is left'
                        ),
                    },
                    'flexible': {
                        'type': 'boolean',
                        'description': (
                            'true if it can be done at any moment of the session regardless of '
                            'order (grinds, purchases, counters); false if it depends on the '
                            'previous steps (story progress)'
                        ),
                    },
                },
            },
        },
        'totalMinutes': {'type': 'number'},
        'warnings': {
            'type': 'array',
            'items': {'type': 'string'},
            'description': (
                'At most 2 warnings, only real risks the player can hit in THIS session from '
                'where they are (a missable, a point of no return); a risk from a later act or '
                'chapter stays out. Each up to 14 words, pt-BR. Empty when there is none'
            ),
        },
        'ifTimeLeft': {
            'type': ['string', 'null'],
            'description': 'What to do with spare time, pt-BR, or null',
        },
    },
}

INSTRUCTIONS = (
    f'Você é o Nexo, do PlatJourney, montando o plano de UMA sessão de jogo. {method.PLAN} '
    'O roteiro tem núcleo e bônus. O núcleo (core true) é o que a sessão promete: 2 ou 3 passos '
    '(1 só em sessões de até 30 minutos), os mais certos de sair de onde o jogador está, que somam '
    'no máximo 60% do tempo disponível; vêm primeiro. O bônus (core false) é o que ainda cabe se '
    'sobrar tempo, depois do núcleo; núcleo e bônus juntos não passam de 85% do tempo, e '
    'enquanto houver troféu que caiba, os bônus chegam perto disso, com troféus de verdade, não '
    'com passos esticados: '
    'deslocamento, tentativas repetidas e cenas sempre comem o resto. Um troféu de história é '
    'estimado de onde o '
    'jogador está até ele, não pelo capítulo inteiro; se o fim do capítulo não cabe com certeza, o '
    'passo é o próximo troféu de história do caminho. Quando houver histórico dos roteiros: um '
    'troféu que quase ninguém fez nos roteiros (menos de um terço) nunca entra no núcleo; só como '
    'bônus, com mais tempo do que você estimaria, ou fica de fora. Um troféu que este jogador não '
    'fez num roteiro anterior não volta ao núcleo, a menos que não reste outro; se voltar, o como '
    'fazer muda a abordagem. Quando houver a rota da jornada, ela é a ordem em que o app já sugere '
    'os próximos troféus a este jogador, do mais próximo ao mais distante: o núcleo sai do começo '
    'dela, na ordem dela, e o primeiro passo é o primeiro troféu da rota, a menos que ele não '
    'caiba no tempo ou o histórico mostre que quase ninguém o faz; nunca ponha no núcleo um troféu '
    'que a rota deixa para depois de outro que ficou de fora. Os bônus podem vir de qualquer '
    'ponto dela. Quando um troféu traz o tempo real dos jogadores, ele é a base do minutes: o '
    '"indo direto" (o quarto mais rápido) é o mínimo; a mediana conta tudo o que jogaram entre '
    'um troféu e outro, então nunca estique um passo até ela se ele é rápido de fazer (beber um '
    'drinque, registrar um carro). Se poucos o fizeram na mesma sessão, ele '
    'costuma pedir mais de uma e só entra como bônus. Nunca aumente os minutos de um passo para '
    'encher a sessão: se os passos somam bem menos que o tempo, o ifTimeLeft diz quanto sobra e '
    'o que fazer com esse tempo (progresso de um contador, preparo do próximo troféu). Um troféu '
    'de lista (tipos, itens, locais) traz no how os itens pelo nome com o jeito rápido de cada '
    'um, nunca só "abra o menu e descubra qual falta". Marque '
    'flexible=true só nos passos que podem ser feitos em qualquer '
    'momento da sessão (grinds, compras, contadores) e coloque-os onde atrapalham menos. Se um '
    'troféu de grind não cabe inteiro, inclua o avanço parcial e diga a meta da sessão. Explique '
    'termos do jogo quando o progresso for menor que 20%. Quando a entrada trouxer "Roteiro '
    'escolhido pelo app", ele já é a escolha, feita pelas chances de cada troféu sair desta '
    'sessão: escreva um passo para cada troféu dele, na mesma ordem, sem trocar, tirar nem '
    'acrescentar nenhum, e com o core e os minutos que ele dá; earns é true, exceto num passo de '
    'progresso. Um passo de progresso é um troféu que não sai nesta sessão: o how diz o que fazer '
    'nos minutos que ele tem e até onde se chega, com o contador do jogador quando houver '
    '("registre 2 dos 5 veículos"), e earns é false. Quando todos os passos são de progresso, o '
    'resumo fala em avançar, nunca em conquistar, e nunca diz que nada sai. Nesse caso '
    'as regras acima de escolha e de tempo já foram aplicadas: seu trabalho é o como, o porquê '
    'e o macete de cada um, e o resumo, os avisos e a sobra. Seja telegráfico: o jogador lê isso '
    'com o controle na mão. Nada de conselhos genéricos nos avisos. Português do Brasil, sem '
    'marcar o gênero de quem joga (nada de "pronto", "preparado", "campeão").'
)


# The player's language, when it is not Portuguese: what they read follows it. The trophy field
# keeps the exact name from the list, which is how the app finds the trophy.
LANGUAGE = {
    'en': (
        ' Idioma: o jogador usa o app em inglês. Escreva summary, how, why, trick, warnings e '
        'ifTimeLeft em inglês, sem misturar português; o campo trophy continua com o nome exato da '
        'lista.'
    ),
}


def schema_for(locale: str) -> dict[str, Any]:
    """The plan's shape, its texts asked in the player's language; the trophy name stays pt-BR."""
    if locale not in LANGUAGE:
        return SCHEMA
    schema = copy.deepcopy(SCHEMA)
    props = schema['properties']
    step = props['steps']['items']['properties']
    for field in (
        props['summary'],
        props['warnings'],
        props['ifTimeLeft'],
        step['how'],
        step['why'],
    ):
        field['description'] = field['description'].replace('pt-BR', 'English')
    return schema


def js_number(n: float) -> str:
    """Numbers as JavaScript prints them (12, not 12.0), so the prompt reads as before."""
    return str(int(n)) if isinstance(n, float) and n.is_integer() else str(n)


def _missing_line(t: Trophy) -> str:
    progress = (
        f' — progresso {t.progress_value or 0}/{t.progress_target}' if t.progress_target else ''
    )
    dlc = ' — DLC' if t.group_id != 'default' else ''
    return (
        f'- [{t.type}] {t.name} ({t.name_en}): {t.detail} — '
        f'{js_number(t.earned_rate)}% de quem joga{progress}{dlc}'
    )


# The latest trophies earned, with their day: where the player is in the game now.
RECENT = 6


def _recent(t: Trophy) -> str:
    return f'{t.name} ({t.earned_at[:10]})' if t.earned_at else t.name


def context(ctx: GameContext) -> str:
    shown = shown_progress(ctx)
    missing = [t for t in ctx.trophies if not t.earned]
    recent = sorted(
        (t for t in ctx.trophies if t.earned), key=lambda t: t.earned_at or '', reverse=True
    )[:RECENT]
    lines = [
        f'Jogo: {ctx.title.name} ({ctx.title.platform}) — {shown.progress}% '
        f'({shown.earned}/{shown.total} troféus{shown.label})',
        f'Tempo jogado: {js_number(ctx.hours_played)}h' if ctx.hours_played is not None else '',
        f'Últimos conquistados, do mais recente: {", ".join(_recent(t) for t in recent)}',
        f'Faltando ({len(missing)}):',
        *(_missing_line(t) for t in missing),
        # Same text as JSON.stringify on the server: compact, accents kept.
        f'\nGuia (JSON): {json.dumps(ctx.guide, ensure_ascii=False, separators=(",", ":"))}'
        if ctx.guide is not None
        else '',
    ]
    return '\n'.join(line for line in lines if line)


# A trophy's record counts once it was in this many closed routes.
MIN_OFFERED = 3


def journey_lines(ctx: GameContext, journey: PlanJourney | None) -> str:
    """The journey's say: where the player is, the route from there and the real times of the
    trophies still missing."""
    if not journey:
        return ''
    missing = {t.name for t in ctx.trophies if not t.earned}
    at = journey.position
    route = [name for name in journey.route if name in missing]
    times = [
        f'{t.trophy}: ~{t.quick or t.minutes} min indo direto, mediana {t.minutes} min '
        f'({t.players} jogadores, {round(t.same_sitting * 100)}% na mesma sessão)'
        for t in journey.times
        if t.trophy in missing
    ]
    lines = [
        f'Posição do jogador na história: {at.unit} {at.at} de {at.total}.' if at else '',
        f'Rota da jornada, do mais próximo ao mais distante: {"; ".join(route)}.' if route else '',
        'Tempo real dos jogadores, do troféu anterior até este: ' + '; '.join(times) + '.'
        if times
        else '',
    ]
    return ''.join(f'\n{line}' for line in lines if line)


def history_lines(ctx: GameContext, history: PlanHistory | None) -> str:
    """How the routes of this game went: per trophy still missing, how many of the routes that had
    it saw it earned, and the ones this player left undone before."""
    if not history:
        return ''
    missing = {t.name for t in ctx.trophies if not t.earned}
    record = [
        f'{o.trophy} {o.done}/{o.offered}'
        for o in history.outcomes
        if o.trophy in missing and o.offered >= MIN_OFFERED
    ]
    missed = [name for name in history.missed if name in missing]
    lines = [
        'Histórico dos roteiros deste jogo, de todos os jogadores (feitos/roteiros em que '
        f'entrou): {"; ".join(record)}.'
        if record
        else '',
        f'Este jogador não fez, em roteiros anteriores: {", ".join(missed)}.' if missed else '',
    ]
    return ''.join(f'\n{line}' for line in lines if line)


def picked_lines(picks: list[odds.Pick]) -> str:
    """The steps the app chose from the odds, for the model to write: in order, core first."""
    if not picks:
        return ''
    rows = [
        f'{i}. {p.odds.trophy}: {"núcleo" if p.core else "bônus"}, progresso: {p.spend} min '
        f'nesta sessão; o troféu leva ~{p.odds.minutes} min e não sai hoje'
        if p.spend is not None
        else f'{i}. {p.odds.trophy}: {"núcleo" if p.core else "bônus"}, ~{p.odds.minutes} min, '
        f'{round(p.odds.chance * 100)}% de chance de sair nesta sessão'
        for i, p in enumerate(picks, 1)
    ]
    return '\nRoteiro escolhido pelo app (escreva exatamente estes passos, nesta ordem):\n' + (
        '\n'.join(rows)
    )


def plan_input(
    ctx: GameContext,
    minutes: float,
    avoid: list[str] | None = None,
    today: str | None = None,
    history: PlanHistory | None = None,
    journey: PlanJourney | None = None,
    picks: list[odds.Pick] | None = None,
) -> str:
    """`avoid` is the route the player asked to replace: its trophies are asked to change.
    `history` is how the routes of this game went, for everyone and for this player; `journey`,
    the journey's route from where the player is and the trophies' real times."""
    day = today or date.today().isoformat()
    redo = (
        f'\nO jogador pediu outro roteiro. O atual tem: {", ".join(avoid)}. Monte um caminho '
        'diferente, com outros troféus que também cabem agora.'
        if avoid
        else ''
    )
    return (
        f'{context(ctx)}\n\n---\nHoje: {day}.{redo}'
        f'{journey_lines(ctx, journey)}{history_lines(ctx, history)}\n'
        f'Tempo disponível nesta sessão: {js_number(minutes)} minutos.{picked_lines(picks or [])}'
    )


async def plan_session(
    ctx: GameContext,
    minutes: float,
    avoid: list[str] | None = None,
    history: PlanHistory | None = None,
    journey: PlanJourney | None = None,
) -> dict[str, Any]:
    """The steps come from the odds of each trophy popping this session (`odds.choose`), and the
    model writes how to do them. When the odds say nothing is likely and short enough, the plan
    is a progress session (`odds.progress`: the long trophies in reach, moved forward, none
    promised) and `fitsIn` is the shortest session in which a trophy can be promised (None when
    none can). Only when nothing in reach is long either does the plan come with no steps, just
    `fitsIn`.
    Without odds (the decision model off or failing), the model chooses as before. The platinum
    itself is never a step."""
    found = await odds.session_odds(ctx, minutes, journey, history)
    # Asked for another route: the trophies of the one on screen go, unless nothing else is left.
    pool = [o for o in found if o.trophy not in set(avoid or [])] or found
    picks = odds.choose(pool, minutes)
    ahead: dict[str, Any] = {}
    if pool and not picks:
        # With the odds in hand, nothing is likely and short enough for this session: the session
        # moves the long trophies in reach forward instead, and says how long would promise one.
        ahead = {'fitsIn': odds.fits_in(pool)}
        picks = odds.progress(pool, minutes)
        if not picks:
            # Nothing in reach to move forward either: no plan, only the time that would do.
            return {
                'summary': '',
                'steps': [],
                'totalMinutes': 0,
                'warnings': [],
                'ifTimeLeft': None,
                **ahead,
            }
    response = await llm.respond(
        instructions=INSTRUCTIONS + LANGUAGE.get(ctx.locale, ''),
        reasoning={'effort': 'low'},
        text={
            'format': {
                'type': 'json_schema',
                'name': 'session_plan',
                'schema': schema_for(ctx.locale),
                'strict': True,
            }
        },
        input=plan_input(ctx, minutes, avoid, history=history, journey=journey, picks=picks),
    )
    plan = cast(dict[str, Any], json.loads(response.output_text))
    return {**fit(plan, picks, ctx), **ahead} if picks else plan


def fit(plan: dict[str, Any], picks: list[odds.Pick], ctx: GameContext) -> dict[str, Any]:
    """The plan held to the app's choice: one step per chosen trophy, in its order, with its
    minutes, core and chance, whatever the model wrote; a trophy the model left out gets its own
    description as the step. Every step pops, except on a progress session (`odds.progress`):
    there each step is `partial`, with the minutes it gets this session, and promises nothing."""
    written = {str(s.get('trophy')): s for s in cast(list[dict[str, Any]], plan.get('steps') or [])}
    detail = {t.name: t.detail for t in ctx.trophies}

    def step(p: odds.Pick) -> dict[str, Any]:
        base = {
            'how': detail.get(p.odds.trophy, ''),
            'why': '',
            'trick': None,
            'flexible': False,
            **written.get(p.odds.trophy, {}),
            'trophy': p.odds.trophy,
            'core': p.core,
        }
        if p.spend is not None:
            return {**base, 'minutes': p.spend, 'earns': False, 'partial': True}
        return {**base, 'minutes': p.odds.minutes, 'earns': True, 'chance': p.odds.chance}

    steps = [step(p) for p in picks]
    return {**plan, 'steps': steps, 'totalMinutes': sum(s['minutes'] for s in steps)}
