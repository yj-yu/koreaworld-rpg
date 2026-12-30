"""Administrative coverage from OSM boundaries in the matching extract."""

from collections import Counter

from shapely import STRtree, covers, from_wkb, points, prepare


class BoundaryIndex:
    def __init__(self, records, level):
        entries = sorted((name, wkb) for code, name, wkb in records if code == level)
        if not entries:
            raise ValueError(f"Missing administrative level {level}")
        self.names = [name for name, _ in entries]
        geometries = [from_wkb(wkb) for _, wkb in entries]
        if any(not g.is_valid or g.is_empty for g in geometries):
            raise ValueError(f"Invalid administrative level {level}")
        prepare(geometries)
        self.tree = STRtree(geometries)

    def lookup(self, locations):
        # The deterministic ordering also settles points exactly on a shared
        # edge. Never assign an offshore sample to the nearest arbitrary town.
        result = [None] * len(locations)
        ixs, jxs = self.tree.query(locations)
        matches = covers(self.tree.geometries[jxs], locations[ixs])
        for i, j in zip(ixs[matches], jxs[matches]):
            name = self.names[j]
            if result[i] is None or name < result[i]:
                result[i] = name
            if name == "서울특별시":
                raise ValueError("Unexpected Seoul sample in regional trace")
        return result


class Regions:
    def __init__(self, records):
        self.provinces = BoundaryIndex(records, "4")
        self.districts = BoundaryIndex(records, "6")
        self.indices = {}

    def assign(self, samples):
        places = points(list(samples))
        provinces = self.provinces.lookup(places)
        districts = self.districts.lookup(places)
        counts = Counter((region, district or "") for region, district
                         in zip(provinces, districts) if region)
        return [
            self.indices.setdefault(pair, len(self.indices))
            for pair in sorted(counts, key=lambda key: (-counts[key], key))
        ]

    @property
    def labels(self):
        return list(self.indices)
