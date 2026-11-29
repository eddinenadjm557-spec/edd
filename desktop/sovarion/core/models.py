"""Typed game-state models. All numeric values are fictional gameplay values."""
from __future__ import annotations

from dataclasses import asdict, dataclass, field
from typing import Any


@dataclass
class Nation:
    name: str
    capital: str
    treasury: float = 65.0
    stability: float = 70.0
    approval: float = 60.0
    tax_rate: float = 22.0
    readiness: float = 55.0
    gdp: float = 250.0
    inflation: float = 4.0
    unemployment: float = 8.0
    industry: float = 48.0
    energy: float = 55.0
    food: float = 65.0
    ai_strategy: str = "balanced"
    research: str | None = None
    research_days_left: int = 0
    completed_research: list[str] = field(default_factory=list)
    relations: dict[str, int] = field(default_factory=dict)
    treaties: dict[str, list[str]] = field(default_factory=dict)
    election_days: int = 365
    administration: str = "Civic Coalition"

    def to_dict(self) -> dict[str, Any]:
        return asdict(self)

    @classmethod
    def from_dict(cls, data: dict[str, Any]) -> "Nation":
        allowed = cls.__dataclass_fields__.keys()
        return cls(**{key: value for key, value in data.items() if key in allowed})


@dataclass
class Formation:
    id: int
    owner: str
    name: str
    domain: str
    latitude: float
    longitude: float
    strength: float = 100.0
    morale: float = 75.0
    supply: float = 100.0
    destination: tuple[float, float] | None = None
    travel_remaining_hours: float = 0.0

    def to_dict(self) -> dict[str, Any]:
        result = asdict(self)
        if self.destination is not None:
            result["destination"] = list(self.destination)
        return result

    @classmethod
    def from_dict(cls, data: dict[str, Any]) -> "Formation":
        raw = dict(data)
        if raw.get("destination") is not None:
            raw["destination"] = tuple(raw["destination"])
        return cls(**raw)


@dataclass
class WorldEvent:
    day: int
    title: str
    description: str
    category: str = "WORLD"

    def to_dict(self) -> dict[str, Any]:
        return asdict(self)


@dataclass
class Campaign:
    day: int = 1
    hour: int = 8
    player_nation: str = "Algeria"
    paused: bool = False
    speed: int = 1
    nations: dict[str, Nation] = field(default_factory=dict)
    formations: list[Formation] = field(default_factory=list)
    events: list[WorldEvent] = field(default_factory=list)
    next_formation_id: int = 1

    def to_dict(self) -> dict[str, Any]:
        return {
            "schema_version": 1,
            "day": self.day,
            "hour": self.hour,
            "player_nation": self.player_nation,
            "paused": self.paused,
            "speed": self.speed,
            "nations": {name: nation.to_dict() for name, nation in self.nations.items()},
            "formations": [unit.to_dict() for unit in self.formations],
            "events": [event.to_dict() for event in self.events],
            "next_formation_id": self.next_formation_id,
        }

    @classmethod
    def from_dict(cls, data: dict[str, Any]) -> "Campaign":
        nations = {name: Nation.from_dict(value) for name, value in data.get("nations", {}).items()}
        formations = [Formation.from_dict(item) for item in data.get("formations", [])]
        events = [WorldEvent(**item) for item in data.get("events", [])]
        return cls(
            day=int(data.get("day", 1)), hour=int(data.get("hour", 8)),
            player_nation=data.get("player_nation", "Algeria"),
            paused=bool(data.get("paused", False)), speed=int(data.get("speed", 1)),
            nations=nations, formations=formations, events=events,
            next_formation_id=int(data.get("next_formation_id", 1)),
        )
