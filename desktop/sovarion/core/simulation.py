"""Game rules and deterministic simulation. No network calls or real-world control."""
from __future__ import annotations

import json
import math
import random
from pathlib import Path

from sovarion.core.models import Campaign, Formation, Nation, WorldEvent
from sovarion.core.world import initial_nations


DOMAIN_SPEED_KMH = {"land": 55.0, "air": 650.0, "naval": 32.0}
RECRUITMENT_COST = {"land": 2.0, "air": 5.0, "naval": 8.0}
RESEARCH = {
    "Industrial automation": ("industry", 45, 8),
    "Renewable energy": ("energy", 40, 10),
    "Logistics network": ("supply", 50, 0),
    "Aerospace engineering": ("air", 65, 8),
    "Maritime engineering": ("naval", 60, 8),
    "Public health": ("stability", 35, 8),
    "National innovation": ("prestige", 55, 5),
}


def haversine_km(a_lat: float, a_lon: float, b_lat: float, b_lon: float) -> float:
    rad = math.radians
    d_lat, d_lon = rad(b_lat - a_lat), rad(b_lon - a_lon)
    q = math.sin(d_lat / 2) ** 2 + math.cos(rad(a_lat)) * math.cos(rad(b_lat)) * math.sin(d_lon / 2) ** 2
    return 6371.0 * 2 * math.atan2(math.sqrt(q), math.sqrt(max(0.0, 1.0 - q)))


def great_circle_point(a_lat: float, a_lon: float, b_lat: float, b_lon: float, fraction: float) -> tuple[float, float]:
    fraction = min(1.0, max(0.0, fraction))
    rad, deg = math.radians, math.degrees
    p1, l1, p2, l2 = rad(a_lat), rad(a_lon), rad(b_lat), rad(b_lon)
    delta = 2 * math.asin(math.sqrt(math.sin((p2 - p1) / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin((l2 - l1) / 2) ** 2))
    if delta < 1e-9:
        return b_lat, b_lon
    a = math.sin((1 - fraction) * delta) / math.sin(delta)
    b = math.sin(fraction * delta) / math.sin(delta)
    x = a * math.cos(p1) * math.cos(l1) + b * math.cos(p2) * math.cos(l2)
    y = a * math.cos(p1) * math.sin(l1) + b * math.cos(p2) * math.sin(l2)
    z = a * math.sin(p1) + b * math.sin(p2)
    latitude = deg(math.atan2(z, math.sqrt(x * x + y * y)))
    longitude = ((deg(math.atan2(y, x)) + 540) % 360) - 180
    return latitude, longitude


class GameSession:
    def __init__(self, campaign: Campaign):
        self.campaign = campaign
        self.rng = random.Random(20261129)

    @classmethod
    def new_campaign(cls) -> "GameSession":
        campaign = Campaign(nations=initial_nations())
        campaign.events.append(WorldEvent(1, "SOVARION campaign begins", "A new global strategy campaign has started.", "WORLD"))
        return cls(campaign)

    @property
    def day(self) -> int:
        return self.campaign.day

    @property
    def player(self) -> Nation:
        return self.campaign.nations[self.campaign.player_nation]

    def select_nation(self, name: str) -> None:
        if name not in self.campaign.nations:
            raise ValueError(f"Unknown nation: {name}")
        self.campaign.player_nation = name

    def apply_policy(self, policy: str) -> None:
        n = self.player
        if policy == "reform":
            if n.treasury < 3: raise ValueError("Insufficient treasury.")
            n.treasury -= 3; n.stability = min(100, n.stability + 5); n.approval = min(100, n.approval + 3)
        elif policy == "tax":
            n.treasury += 5; n.tax_rate = min(50, n.tax_rate + 2); n.approval = max(0, n.approval - 4); n.stability = max(0, n.stability - 2)
        elif policy == "defense":
            if n.treasury < 6: raise ValueError("Insufficient treasury.")
            n.treasury -= 6; n.readiness = min(100, n.readiness + 8)
        else:
            raise ValueError("Unknown policy.")
        self._event("Policy implemented", f"{n.name} changed its domestic policy ({policy}).", "POLITICS")

    def recruit(self, domain: str, latitude: float, longitude: float) -> Formation:
        if domain not in RECRUITMENT_COST:
            raise ValueError("Unknown formation domain.")
        nation = self.player
        cost = RECRUITMENT_COST[domain]
        if nation.treasury < cost:
            raise ValueError("Insufficient treasury.")
        nation.treasury -= cost
        unit = Formation(
            id=self.campaign.next_formation_id, owner=nation.name,
            name=f"{domain.title()} Formation {self.campaign.next_formation_id:02d}",
            domain=domain, latitude=latitude, longitude=longitude,
        )
        self.campaign.next_formation_id += 1
        self.campaign.formations.append(unit)
        self._event("Formation recruited", f"{unit.name} joined {nation.name}.", "MILITARY")
        return unit

    def order_move(self, formation_id: int, latitude: float, longitude: float) -> float:
        unit = self._formation(formation_id)
        distance = haversine_km(unit.latitude, unit.longitude, latitude, longitude)
        unit.destination = (latitude, longitude)
        unit.travel_remaining_hours = distance / DOMAIN_SPEED_KMH[unit.domain]
        self._event("Movement order issued", f"{unit.name}: {distance:,.0f} km estimated.", "MILITARY")
        return distance

    def start_research(self, project: str) -> None:
        if project not in RESEARCH:
            raise ValueError("Unknown research project.")
        if self.player.research is not None:
            raise ValueError("A research project is already active.")
        _effect, days, _value = RESEARCH[project]
        self.player.research = project
        self.player.research_days_left = days

    def sign_treaty(self, other: str, treaty: str) -> None:
        if other == self.player.name or other not in self.campaign.nations:
            raise ValueError("Choose another valid nation.")
        if treaty not in {"trade", "pact", "alliance", "science"}:
            raise ValueError("Unknown treaty.")
        self.player.treaties.setdefault(other, [])
        if treaty not in self.player.treaties[other]:
            self.player.treaties[other].append(treaty)
        self.player.relations[other] = min(100, self.player.relations.get(other, 0) + 12)
        self.campaign.nations[other].relations[self.player.name] = min(100, self.campaign.nations[other].relations.get(self.player.name, 0) + 5)
        self._event("Agreement signed", f"{self.player.name} signed {treaty} with {other}.", "DIPLOMACY")

    def resolve_engagement(self, formation_id: int) -> str:
        unit = self._formation(formation_id)
        nation = self.campaign.nations[unit.owner]
        attack = unit.strength * unit.morale / 100 * unit.supply / 100 * (0.65 + nation.readiness / 250)
        defense = 45 + self.rng.randint(0, 74)
        ratio = attack / max(1, defense)
        result = "TACTICAL VICTORY" if ratio >= 1.15 else "SETBACK" if ratio <= 0.82 else "STALEMATE"
        loss = 3 if result == "TACTICAL VICTORY" else 8 if result == "SETBACK" else 5
        unit.strength = max(0, unit.strength - loss)
        unit.supply = max(0, unit.supply - 8)
        unit.morale = min(100, max(0, unit.morale + (3 if result == "TACTICAL VICTORY" else -2)))
        nation.readiness = max(0, nation.readiness - 2)
        self._event("Engagement resolved", f"{unit.name}: {result}.", "COMBAT")
        return result

    def advance_day(self) -> None:
        self.campaign.day += 1
        for nation in self.campaign.nations.values():
            income = max(0.2, nation.gdp * 0.002 + nation.tax_rate * 0.015)
            nation.treasury += income - 0.18 - max(0, 55 - nation.readiness) * 0.002
            nation.gdp = max(10, nation.gdp * (1 + (nation.industry - 50) / 10000))
            nation.inflation = max(0, min(40, nation.inflation + (nation.treasury < 5) * 0.08 - 0.015))
            nation.unemployment = max(1, min(35, nation.unemployment + (50 - nation.industry) * 0.002))
            nation.election_days -= 1
            if nation.election_days <= 0:
                nation.administration = "National Renewal Coalition" if nation.approval >= 50 else "Civic Opposition"
                nation.approval = min(100, max(0, nation.approval + (2 if nation.stability >= 50 else -2)))
                nation.election_days = 365
                if nation.name == self.campaign.player_nation:
                    self._event("Election concluded", f"A fictional election cycle concluded in {nation.name}.", "POLITICS")
            if nation.research:
                nation.research_days_left -= 1
                if nation.research_days_left <= 0:
                    effect, _days, value = RESEARCH[nation.research]
                    if effect == "industry": nation.industry = min(100, nation.industry + value)
                    elif effect == "energy": nation.energy = min(100, nation.energy + value)
                    elif effect == "supply":
                        for unit in self.campaign.formations:
                            if unit.owner == nation.name: unit.supply = min(100, unit.supply + 25)
                    elif effect in {"air", "naval"}: nation.readiness = min(100, nation.readiness + value)
                    elif effect == "stability": nation.stability = min(100, nation.stability + value)
                    elif effect == "prestige": nation.approval = min(100, nation.approval + value)
                    nation.completed_research.append(nation.research)
                    self._event("Research completed", f"{nation.name} completed {nation.research}.", "RESEARCH") if nation.name == self.campaign.player_nation else None
                    nation.research = None
                    nation.research_days_left = 0
            self._advance_ai(nation)
        self._advance_formations(24)
        self.campaign.hour = 8
        self._event("Daily world update", "National economies and government simulations advanced.", "WORLD")

    def _advance_ai(self, nation: Nation) -> None:
        strategy = nation.ai_strategy
        if strategy == "industrial":
            nation.industry = min(100, nation.industry + 0.15)
        elif strategy == "energy":
            nation.energy = min(100, nation.energy + 0.18)
        elif strategy == "social":
            nation.stability = min(100, nation.stability + 0.1)
        elif strategy == "trade":
            nation.food = min(100, nation.food + 0.12)
        if nation.treasury < 2:
            nation.stability = max(0, nation.stability - 0.1)

    def _advance_formations(self, hours: float) -> None:
        for unit in self.campaign.formations:
            if unit.destination is None or unit.travel_remaining_hours <= 0:
                continue
            travel = min(hours, unit.travel_remaining_hours)
            distance = DOMAIN_SPEED_KMH[unit.domain] * travel
            total = haversine_km(unit.latitude, unit.longitude, *unit.destination)
            fraction = 1.0 if total <= 0 else min(1.0, distance / total)
            unit.latitude, unit.longitude = great_circle_point(unit.latitude, unit.longitude, *unit.destination, fraction)
            unit.travel_remaining_hours -= travel
            unit.supply = max(0, unit.supply - distance * (0.0002 if unit.domain == "air" else 0.0003 if unit.domain == "naval" else 0.00045))
            if unit.travel_remaining_hours <= 0:
                unit.latitude, unit.longitude = unit.destination
                unit.destination = None
                self._event("Formation arrived", f"{unit.name} reached its destination.", "MILITARY")

    def _formation(self, formation_id: int) -> Formation:
        for unit in self.campaign.formations:
            if unit.id == formation_id:
                return unit
        raise ValueError("Formation not found.")

    def _event(self, title: str, description: str, category: str = "WORLD") -> None:
        self.campaign.events.insert(0, WorldEvent(self.campaign.day, title, description, category))
        del self.campaign.events[100:]

    def save(self, path: Path) -> None:
        path.parent.mkdir(parents=True, exist_ok=True)
        temporary = path.with_suffix(path.suffix + ".tmp")
        temporary.write_text(json.dumps(self.campaign.to_dict(), indent=2), encoding="utf-8")
        temporary.replace(path)

    @classmethod
    def load(cls, path: Path) -> "GameSession":
        data = json.loads(path.read_text(encoding="utf-8"))
        version = data.get("schema_version", 1)
        if version != 1:
            raise ValueError(f"Unsupported save schema: {version}")
        campaign = Campaign.from_dict(data)
        if campaign.player_nation not in campaign.nations:
            raise ValueError("Save references an unknown player nation.")
        return cls(campaign)
