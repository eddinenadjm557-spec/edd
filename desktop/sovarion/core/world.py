"""World metadata and approximate strategic location markers.

These markers are illustrative gameplay points, not authoritative GIS or infrastructure data.
"""
from __future__ import annotations

COUNTRIES = {
    "Algeria": ("Algiers", "Africa", "DZ"),
    "Morocco": ("Rabat", "Africa", "MA"),
    "Tunisia": ("Tunis", "Africa", "TN"),
    "Egypt": ("Cairo", "Africa", "EG"),
    "Senegal": ("Dakar", "Africa", "SN"),
    "Nigeria": ("Abuja", "Africa", "NG"),
    "Kenya": ("Nairobi", "Africa", "KE"),
    "South Africa": ("Pretoria", "Africa", "ZA"),
    "France": ("Paris", "Europe", "FR"),
    "United Kingdom": ("London", "Europe", "GB"),
    "Germany": ("Berlin", "Europe", "DE"),
    "Spain": ("Madrid", "Europe", "ES"),
    "Netherlands": ("Amsterdam", "Europe", "NL"),
    "Turkey": ("Ankara", "Asia", "TR"),
    "Russia": ("Moscow", "Europe/Asia", "RU"),
    "China": ("Beijing", "Asia", "CN"),
    "Japan": ("Tokyo", "Asia", "JP"),
    "India": ("New Delhi", "Asia", "IN"),
    "United States": ("Washington, D.C.", "North America", "US"),
    "Canada": ("Ottawa", "North America", "CA"),
    "Brazil": ("Brasilia", "South America", "BR"),
    "Australia": ("Canberra", "Oceania", "AU"),
    "United Arab Emirates": ("Abu Dhabi", "Asia", "AE"),
    "Singapore": ("Singapore", "Asia", "SG"),
}

# name, country, kind, latitude, longitude
LOCATIONS = [
    ("Algiers", "Algeria", "city", 36.7538, 3.0588),
    ("Oran", "Algeria", "city", 35.6971, -0.6308),
    ("Tlemcen", "Algeria", "city", 34.8888, -1.3167),
    ("Constantine", "Algeria", "city", 36.3650, 6.6147),
    ("Annaba", "Algeria", "city", 36.9000, 7.7667),
    ("Ghardaia", "Algeria", "city", 32.4909, 3.6735),
    ("Port of Algiers", "Algeria", "port", 36.7700, 3.0600),
    ("Port of Oran", "Algeria", "port", 35.7100, -0.6500),
    ("Houari Boumediene Airport", "Algeria", "airport", 36.6910, 3.2154),
    ("Oran Es Senia Airport", "Algeria", "airport", 35.6239, -0.6212),
    ("Rabat", "Morocco", "city", 34.0209, -6.8416),
    ("Tunis", "Tunisia", "city", 36.8065, 10.1815),
    ("Cairo", "Egypt", "city", 30.0444, 31.2357),
    ("Dakar", "Senegal", "city", 14.7167, -17.4677),
    ("Lagos", "Nigeria", "city", 6.5244, 3.3792),
    ("Nairobi", "Kenya", "city", -1.2921, 36.8219),
    ("Paris", "France", "city", 48.8566, 2.3522),
    ("London", "United Kingdom", "city", 51.5072, -0.1276),
    ("Berlin", "Germany", "city", 52.5200, 13.4050),
    ("Madrid", "Spain", "city", 40.4168, -3.7038),
    ("Istanbul", "Turkey", "city", 41.0082, 28.9784),
    ("Moscow", "Russia", "city", 55.7558, 37.6173),
    ("Beijing", "China", "city", 39.9042, 116.4074),
    ("Tokyo", "Japan", "city", 35.6762, 139.6503),
    ("New Delhi", "India", "city", 28.6139, 77.2090),
    ("Washington", "United States", "city", 38.9072, -77.0369),
    ("New York", "United States", "city", 40.7128, -74.0060),
    ("Brasilia", "Brazil", "city", -15.7939, -47.8828),
    ("Ottawa", "Canada", "city", 45.4215, -75.6972),
    ("Canberra", "Australia", "city", -35.2809, 149.1300),
    ("Port of Rotterdam", "Netherlands", "port", 51.9244, 4.4777),
    ("Port of Marseille", "France", "port", 43.2965, 5.3698),
    ("Port of Singapore", "Singapore", "port", 1.2644, 103.8220),
    ("Port of Shanghai", "China", "port", 31.2304, 121.4737),
    ("Port of Santos", "Brazil", "port", -23.9608, -46.3336),
    ("Port of Durban", "South Africa", "port", -29.8587, 31.0218),
    ("Paris Charles de Gaulle", "France", "airport", 49.0097, 2.5479),
    ("London Heathrow", "United Kingdom", "airport", 51.4700, -0.4543),
    ("Istanbul Airport", "Turkey", "airport", 41.2753, 28.7519),
    ("Dubai International", "United Arab Emirates", "airport", 25.2532, 55.3657),
    ("Beijing Capital", "China", "airport", 40.0799, 116.6031),
    ("Tokyo Haneda", "Japan", "airport", 35.5494, 139.7798),
    ("JFK Airport", "United States", "airport", 40.6413, -73.7781),
    ("Sydney Kingsford Smith", "Australia", "airport", -33.9399, 151.1753),
]

def initial_nations():
    from sovarion.core.models import Nation
    return {
        name: Nation(name=name, capital=capital)
        for name, (capital, _continent, _code) in COUNTRIES.items()
    }
