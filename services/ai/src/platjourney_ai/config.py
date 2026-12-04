"""Settings from the environment. The repository's root .env is shared with the Bun server."""

from pathlib import Path
from typing import Literal

from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict

ROOT_ENV = Path(__file__).resolve().parents[4] / '.env'


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=ROOT_ENV, extra='ignore')

    # Where the text comes from. The vectors always come from OpenAI.
    ai_provider: Literal['openai', 'anthropic', 'codex'] = 'openai'
    # The longest chat answer, reasoning included, so a request for a long text cannot spend more
    # than a chat is worth. Nexo's answers are ~12 lines.
    chat_max_output_tokens: int = 4000

    # A provider and model per feature, as `provider` or `provider:model` (`openai:gpt-5.5`,
    # `anthropic:claude-haiku-5-5`). Unset, a feature uses AI_PROVIDER with OPENAI_MODEL or
    # ANTHROPIC_MODEL. The feature is the action the server
    # tags each request with.
    ai_model_chat: str = ''
    ai_model_tip: str = ''
    ai_model_plan: str = ''
    ai_model_recommend: str = ''
    ai_model_guide: str = ''
    ai_model_guide_index: str = ''
    ai_model_server_check: str = ''
    # The model that grades Nexo's answers in the evals (`bun run ai:eval answers`).
    ai_model_judge: str = ''
    # The model that puts a player's question in English before the deep guide search. It runs
    # inside another feature's request (the chat), so it is chosen here and not by the action;
    # unset on OpenAI it is a small model (llm.STEP_MODELS), for a one-line job.
    ai_model_search: str = ''

    # Hosted web search (OpenAI only). Off, every answer comes from the stored guides, the deep
    # guide passages and the catalog, which is cheaper and faster.
    ai_web_search: bool = True
    # With web search off, a chat question the deep guide has no passage for may still search the
    # web, up to this many times a day for the whole instance. 0 turns it off.
    ai_gap_search_daily: int = 0

    openai_api_key: str = ''
    # The decision model that estimates where a trophy falls before players say (ADR-017). Unset,
    # the journey keeps its own estimate (halfway through the guide's range, the PSN rarity).
    typesafe_api_key: str = ''
    decision_model: str = 'jev-latest'
    openai_model: str = 'gpt-5.5'
    anthropic_api_key: str = ''
    # The Claude model a feature routed to `anthropic` with no model of its own runs.
    anthropic_model: str = 'claude-opus-5-5'
    embedding_model: str = 'text-embedding-3-small'
    # Speech to text for the chat's mic: always OpenAI, whatever AI_PROVIDER says.
    transcribe_model: str = 'gpt-4o-mini-transcribe'

    surreal_url: str = 'http://localhost:8000/rpc'
    surreal_user: str = 'root'
    surreal_pass: str
    surreal_ns: str = 'platjourney'
    surreal_db: str = 'main'

    # Only the Bun server calls this service; it sends this token on every request.
    # At least 32 characters: an empty or short token would leave the service open.
    ai_token: str = Field(min_length=32)
    ai_host: str = '127.0.0.1'
    # PlatJourney's pages in the App Store and Google Play (the same the server shows), for Nexo to
    # send a player who asks where to download the app. Unset, Nexo mentions no app to download.
    app_store_ios_url: str = ''
    app_store_android_url: str = ''
    ai_port: int = 8100


settings = Settings()  # pyright: ignore[reportCallIssue]
