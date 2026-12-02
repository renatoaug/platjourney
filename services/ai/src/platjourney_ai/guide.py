"""The platinum guide: one web research per catalog game, written in English from the English
guides it reads, and its pt-BR translation, returned as structured JSON."""

import copy
import json
from typing import Any, cast

from pydantic import BaseModel

from . import llm
from .schemas import Game, Trophy


def _key_trophy() -> dict[str, Any]:
    return {
        'type': ['object', 'null'],
        'additionalProperties': False,
        'required': ['trophy', 'why'],
        'properties': {
            'trophy': {'type': 'string', 'description': 'Exact English trophy name from the list'},
            'why': {'type': 'string', 'description': 'One line in English'},
        },
    }


SCHEMA: dict[str, Any] = {
    'type': 'object',
    'additionalProperties': False,
    'required': [
        'difficulty',
        'hours',
        'playthroughs',
        'hasMissables',
        'hasOnline',
        'overview',
        'glossary',
        'missables',
        'roadmap',
        'earlyTips',
        'onlineTrophies',
        'easiest',
        'hardest',
        'mostTedious',
        'tricks',
        'buggy',
        'collectibles',
        'difficultyTrophy',
        'postgame',
        'pointOfNoReturn',
        'autopop',
        'sources',
        'unobtainable',
    ],
    'properties': {
        'difficulty': {
            'type': 'number',
            'description': 'Platinum difficulty from 1 to 10, as guides rate it',
        },
        'hours': {'type': 'number', 'description': 'Estimated hours to platinum'},
        'playthroughs': {'type': 'number'},
        'hasMissables': {'type': 'boolean'},
        'hasOnline': {'type': 'boolean', 'description': 'Any trophy requires online play'},
        'overview': {
            'type': 'string',
            'description': 'Two sentences in English about what the platinum is like',
        },
        'glossary': {
            'type': 'array',
            'description': (
                'Game terms a beginner does not know (acronyms, systems, activities, places), '
                'each with a one-line English explanation'
            ),
            'items': {
                'type': 'object',
                'additionalProperties': False,
                'required': ['term', 'meaning'],
                'properties': {'term': {'type': 'string'}, 'meaning': {'type': 'string'}},
            },
        },
        'missables': {
            'type': 'array',
            'items': {
                'type': 'object',
                'additionalProperties': False,
                'required': ['trophy', 'when', 'how'],
                'properties': {
                    'trophy': {
                        'type': 'string',
                        'description': 'Exact English trophy name from the list',
                    },
                    'when': {
                        'type': 'string',
                        'description': 'Chapter/mission/point where it can be missed',
                    },
                    'how': {'type': 'string'},
                },
            },
        },
        'roadmap': {
            'type': 'array',
            'items': {
                'type': 'object',
                'additionalProperties': False,
                'required': ['phase', 'goal', 'trophies'],
                'properties': {
                    'phase': {'type': 'string'},
                    'goal': {'type': 'string'},
                    'trophies': {'type': 'array', 'items': {'type': 'string'}},
                },
            },
        },
        'earlyTips': {
            'type': 'array',
            'items': {'type': 'string'},
            'description': 'Up to 5 tips for the first hours that save time later, in English',
        },
        'onlineTrophies': {
            'type': 'array',
            'description': (
                'Trophies that need online/multiplayer, with what exactly and whether boosting '
                'with a partner works'
            ),
            'items': {
                'type': 'object',
                'additionalProperties': False,
                'required': ['trophy', 'what', 'boostable'],
                'properties': {
                    'trophy': {'type': 'string'},
                    'what': {'type': 'string'},
                    'boostable': {'type': 'boolean'},
                },
            },
        },
        'easiest': _key_trophy(),
        'hardest': _key_trophy(),
        'mostTedious': _key_trophy(),
        'tricks': {
            'type': 'array',
            'description': (
                'Shortcuts, exploits and community tricks that make a trophy much easier (e.g. a '
                'mission with infinite fuel to grind drifting). Only real, sourced tricks.'
            ),
            'items': {
                'type': 'object',
                'additionalProperties': False,
                'required': ['trophy', 'trick', 'source'],
                'properties': {
                    'trophy': {'type': 'string'},
                    'trick': {'type': 'string', 'description': 'Concrete steps in English'},
                    'source': {
                        'type': 'string',
                        'description': 'Site or community name, no URL',
                    },
                },
            },
        },
        'buggy': {
            'type': 'array',
            'description': (
                'Trophies known to glitch or not unlock on this edition and platform, one entry '
                'per trophy (a glitch that hits two trophies becomes two entries)'
            ),
            'items': {
                'type': 'object',
                'additionalProperties': False,
                'required': ['trophy', 'issue', 'workaround', 'reported', 'status'],
                'properties': {
                    'trophy': {
                        'type': 'string',
                        'description': 'Exact English name of a single trophy',
                    },
                    'issue': {'type': 'string'},
                    'workaround': {'type': 'string'},
                    'reported': {
                        'type': 'string',
                        'description': (
                            'When and on which version the reports are from, in English (e.g. '
                            '"reports from 2013, PS3 version" or "reports from 2024 on the PS5 '
                            'version")'
                        ),
                    },
                    'status': {
                        'type': 'string',
                        'enum': ['recent', 'old', 'fixed', 'unconfirmed'],
                        'description': (
                            'recent: reported in the last 2 years on this version; old: only '
                            'older reports, may be fixed by patches; fixed: a patch fixed it; '
                            'unconfirmed: a single report'
                        ),
                    },
                },
            },
        },
        'collectibles': {
            'type': ['string', 'null'],
            'description': (
                'How many collectibles the platinum needs and whether an in-game tracker '
                'exists; in English'
            ),
        },
        'difficultyTrophy': {
            'type': ['string', 'null'],
            'description': (
                'Whether a trophy needs a specific difficulty: which trophy and difficulty, '
                'whether difficulty trophies stack, and whether you can lower the difficulty '
                'mid-game without losing it; in English. Null when no trophy depends on difficulty.'
            ),
        },
        'postgame': {
            'type': ['string', 'null'],
            'description': (
                'What is left after the ending: free roam, chapter or mission select, NG+, and '
                'whether missed trophies can be cleaned up there; in English'
            ),
        },
        'pointOfNoReturn': {
            'type': ['string', 'null'],
            'description': (
                'Whether the game locks content after a point and what to finish before it, '
                'in English'
            ),
        },
        'autopop': {
            'type': ['string', 'null'],
            'description': (
                'Whether PS4/PS5 versions share saves and auto-pop trophies (stackable lists), '
                'English'
            ),
        },
        'sources': {
            'type': 'array',
            'items': {'type': 'string'},
            'description': 'Site names used, no URLs',
        },
        'unobtainable': {
            'type': ['string', 'null'],
            'description': (
                'Only when the platinum can no longer be earned today (servers shut down, '
                'content delisted): one line in English saying why and since when. Otherwise null.'
            ),
        },
    },
}

INSTRUCTIONS = ' '.join(
    [
        'You research platinum trophy guides. Search the web for complete written trophy guides '
        'and trophy hunting communities, and return a structured summary written in English.',
        'Research the exact edition and platform given: remasters and ports often have their '
        'own trophy list, fixes and glitches. Leave out bugs and tips that only apply to another '
        'version unless someone confirms them on this one.',
        'Be surgical: name the exact mission, chapter, region, character, ally, item, build or '
        'setting. Never give generic advice such as "pick a mission where allies distract the '
        'boss"; say which mission and which allies.',
        'Write the facts, never the research: no "the sources say", "according to the guide" or '
        '"sources disagree" in any field. When something is unconfirmed, say it plainly '
        '("the total is not confirmed yet"). Sources are credited only in the sources and source '
        'fields.',
    ]
)


class Edition(BaseModel):
    """The PSN trophy list's own name and platform ("Far Cry 3 Classic Edition", PS4)."""

    name: str
    platform: str


def trophy_list(trophies: list[Trophy]) -> str:
    return '\n'.join(f'- [{t.type}] {t.name_en}: {t.detail_en}' for t in trophies)


def prompt(game: Game, trophies: list[Trophy] | None, edition: Edition | None) -> tuple[str, str]:
    """Instructions and input. With the PSN trophy list the guide uses exact trophy names;
    without it (a game the player does not own) it is web-only. The catalog groups every
    release of a game under one entry, so the edition names the one to research."""
    platform = (
        edition.platform
        if edition
        else '/'.join(p for p in game.platforms if p.startswith('PS')) or 'PlayStation'
    )
    name = edition.name if edition else game.name
    if trophies is not None:
        return (
            f'{INSTRUCTIONS} Use only trophy names from the provided list.',
            f'Game: {name} ({platform} trophy list)\n\nTrophy list:\n{trophy_list(trophies)}',
        )
    return (
        f'{INSTRUCTIONS} Use the official English trophy names as the guides list them.',
        f'Game: {name} ({platform})',
    )


async def research(
    game: Game, trophies: list[Trophy] | None = None, edition: Edition | None = None
) -> dict[str, Any]:
    """The guide in English, as the sources are, and its pt-BR translation (None when the
    translation did not line up with the guide; the English one is then the only one)."""
    instructions, input = prompt(game, trophies, edition)
    english = await llm.research_json('platinum_guide', instructions, input, SCHEMA)
    return {'guide': english, 'translation': await translate(english, trophies)}


# Fields that name trophies: they are not translated but mapped to the pt-BR name of the same
# trophy from the PSN list (the app matches trophies by either name, so an unmapped one still
# works). Site names, statuses and kinds stay as they are.
TROPHY_FIELDS = {'trophy', 'trophies'}
KEPT_FIELDS = {'source', 'sources', 'status', 'kind'}


def texts(value: Any, path: str = '') -> dict[str, str]:
    """The text a player reads, by path ("tricks.3.trick"): every string outside the trophy and
    kept fields."""
    found: dict[str, str] = {}
    if isinstance(value, dict):
        for key, item in cast(dict[str, Any], value).items():
            if key not in TROPHY_FIELDS and key not in KEPT_FIELDS:
                found |= texts(item, f'{path}.{key}' if path else key)
    elif isinstance(value, list):
        for i, item in enumerate(cast(list[Any], value)):
            found |= texts(item, f'{path}.{i}')
    elif isinstance(value, str) and value.strip():
        found[path] = value
    return found


def _put(guide: dict[str, Any], path: str, text: str) -> None:
    *parents, last = path.split('.')
    node: Any = guide
    for part in parents:
        node = (
            cast(list[Any], node)[int(part)]
            if isinstance(node, list)
            else cast(dict[str, Any], node)[part]
        )
    if isinstance(node, list):
        cast(list[Any], node)[int(last)] = text
    else:
        cast(dict[str, Any], node)[last] = text


def _rename(value: Any, names: dict[str, str]) -> Any:
    """The value with every trophy field mapped through `names`."""
    if isinstance(value, list):
        return [_rename(v, names) for v in cast(list[Any], value)]
    if not isinstance(value, dict):
        return value
    out: dict[str, Any] = {}
    for key, item in cast(dict[str, Any], value).items():
        if key == 'trophy' and isinstance(item, str):
            out[key] = names.get(item, item)
        elif key == 'trophies' and isinstance(item, list):
            out[key] = [names.get(n, n) if isinstance(n, str) else n for n in cast(list[Any], item)]
        else:
            out[key] = _rename(item, names)
    return out


TRANSLATE = (
    'Translate a PlayStation platinum guide from English to Brazilian Portuguese, the way a '
    'Brazilian trophy hunter writes. You get a list of {path, text}; return the same paths, each '
    'with its translation. Translate every sentence: never summarize, merge or drop one. Keep the '
    'same line breaks and the same **bold** marks around the same names. Game terms that Brazilian '
    'players say in English (boss, grind, NG+, DLC, farm) stay in English. Trophy names that '
    'appear in the text use the pt-BR names given in "names" when there is one.'
)

TRANSLATION_SCHEMA: dict[str, Any] = {
    'type': 'object',
    'additionalProperties': False,
    'required': ['strings'],
    'properties': {
        'strings': {
            'type': 'array',
            'items': {
                'type': 'object',
                'additionalProperties': False,
                'required': ['path', 'text'],
                'properties': {'path': {'type': 'string'}, 'text': {'type': 'string'}},
            },
        }
    },
}


def lines_up(source: str, translated: str) -> bool:
    """Whether a translation kept the text's shape: its line breaks and bold marks."""
    return source.count('\n') == translated.count('\n') and source.count('**') == translated.count(
        '**'
    )


async def translate(guide: dict[str, Any], trophies: list[Trophy] | None) -> dict[str, Any] | None:
    """The guide in pt-BR: its text translated and its trophy names mapped to the PSN list's pt-BR
    names; None when a translated text is missing or does not keep its source's shape."""
    names = {t.name_en: t.name for t in trophies or [] if t.name_en and t.name}
    strings = texts(guide)
    out: dict[str, str] = {}
    if strings:
        data = await llm.answer_json(
            'guide_translation',
            TRANSLATE,
            json.dumps(
                {'names': names, 'strings': [{'path': k, 'text': v} for k, v in strings.items()]},
                ensure_ascii=False,
            ),
            TRANSLATION_SCHEMA,
        )
        out = {item['path']: item['text'] for item in data['strings']}
        if set(out) != set(strings) or not all(lines_up(strings[k], out[k]) for k in strings):
            return None
    pt = copy.deepcopy(guide)
    for path, text in out.items():
        _put(pt, path, text)
    return _rename(pt, names)
