extends RefCounted

# A staged replay and the replies from the local process cross the same JSON
# boundary. Validate everything the player indexes before replacing a result.
const ROLES := ["WORKER", "STUDENT", "CHILD", "RETIREE", "HOMEMAKER", "SHOPKEEPER", "NIGHT"]
const ACTIVITIES := ["HOME", "WORK", "TRANSIT", "OUT", "SCHOOL"]
const HALF_HOUR := 1800000
const DAY := 48 * HALF_HOUR
const KST := 9 * 3600000

static func _number(value: Variant) -> bool:
	return (value is float or value is int) and is_finite(value)

# GDScript raises an error for comparisons such as Array != int. JSON
# parses numbers as floats even when the expected value is a local integer.
static func matches(value: Variant, expected: Variant) -> bool:
	return (typeof(value) == typeof(expected) or (_number(value) and _number(expected))) and value == expected

static func _integer(value: Variant) -> bool:
	return _number(value) and absf(value) <= 9007199254740991.0 and value == floorf(value)

static func _economy(value: Variant) -> bool:
	return value is Dictionary and _number(value.get("minWage")) and value.minWage > 0 \
			and _number(value.get("unemployment")) and value.unemployment >= 0 and value.unemployment <= 100

static func _sky(value: Variant) -> bool:
	if not value is Dictionary or not _number(value.get("phase")) or value.phase < 0 or value.phase > 1:
		return false
	for body in [value.get("sun"), value.get("moon")]:
		if not body is Dictionary or not _number(body.get("az")) or not _number(body.get("alt")):
			return false
	return true

static func _resident(row: Variant) -> bool:
	if not row is Dictionary or not row.get("id") is String or row.id.get_slice_count(":") < 3 \
			or row.id.get_slice(":", 2).is_empty() or row.get("role") not in ROLES \
			or not row.get("activity") is Array or row.activity.size() != 48:
		return false
	for action in row.activity:
		if action not in ACTIVITIES:
			return false
	return true

static func valid_day(day: Variant, world: String, terrain: Array, reference: Dictionary) -> bool:
	if not day is Dictionary or not _integer(day.get("offset")) or not _integer(day.get("wage")) or day.wage <= 0 \
			or not day.get("samples") is Array or day.samples.size() != 48 \
			or not day.get("sun") is Dictionary or not day.sun.get("track") is Array or day.sun.track.size() != 48 \
			or not day.get("residents") is Array or day.residents.is_empty() or not _economy(day.get("alternativeEconomy")):
		return false
	var first = day.samples[0]
	if not first is Dictionary or not _integer(first.get("utcMs")) or not first.get("tile") is Array \
			or first.tile.size() != 2 or terrain.size() != 2:
		return false
	for i in 2:
		if not _integer(first.tile[i]) or not matches(terrain[i], floorf(first.tile[i] / 2.0)):
			return false
	var midnight := int(first.utcMs)
	if (midnight + KST) % DAY != 0:
		return false
	if not reference.is_empty():
		var base: Dictionary = reference.samples[0]
		if first.tile != base.tile or midnight != base.utcMs + (day.offset - reference.offset) * DAY:
			return false
	var date := Time.get_date_string_from_unix_time((midnight + KST) / 1000)
	for i in 48:
		var frame = day.samples[i]
		if not frame is Dictionary or not matches(frame.get("schema"), 1) or not matches(frame.get("world"), world) \
				or not matches(frame.get("tile"), first.tile) or not matches(frame.get("utcMs"), midnight + i * HALF_HOUR) \
				or not frame.get("kst") is Dictionary \
				or not matches(frame.kst.get("hour"), i * 0.5) or not matches(frame.kst.get("date"), date) \
				or not _economy(frame.get("economy")) or not _sky(day.sun.track[i]) or not frame.get("citizens") is Array:
			return false
		for citizen in frame.citizens:
			if not citizen is Dictionary or citizen.get("activity") not in ACTIVITIES:
				return false
	for resident in day.residents:
		if not _resident(resident):
			return false
	return true

static func valid_shore(shore: Variant) -> bool:
	if not shore is Dictionary or not shore.get("place") is String \
			or not _integer(shore.get("maximum")) or shore.maximum < 0 \
			or not _number(shore.get("limit")) or shore.limit <= 0 or not _number(shore.get("period")) or shore.period <= 0 \
			or not _number(shore.get("spacing")) or shore.spacing <= 0 \
			or not shore.get("surface") is Array or shore.surface.size() <= 64:
		return false
	for vector in [shore.get("origin"), shore.get("direction")]:
		if not vector is Array or vector.size() != 3 or not vector.all(_number):
			return false
	var d: Array = shore.direction
	return d[1] == 0 and is_equal_approx(Vector2(d[0], d[2]).length_squared(), 1.0) and shore.surface.all(_number)

static func valid_throw(data: Variant, shore: Dictionary, best: int, throws: int) -> bool:
	if not data is Dictionary or not matches(data.get("place"), shore.place) or not matches(data.get("prev"), best) \
			or not matches(data.get("throws"), throws + 1) or not _integer(data.get("n")) or data.n < 0 or data.n > shore.maximum \
			or not matches(data.get("best"), maxi(best, int(data.n))) or not _number(data.get("pw")) or data.pw < 0 or data.pw > 1 \
			or not _number(data.get("gravity")) or data.gravity <= 0 \
			or not data.get("points") is Array or data.points.size() != data.n + 2:
		return false
	# The interpolator divides by the time between successive contacts.
	var origin := Vector2(shore.origin[0], shore.origin[2])
	var axis := Vector2(shore.direction[0], shore.direction[2])
	var distance := 0.0
	var previous := -1.0
	for point in data.points:
		if not point is Array or point.size() != 4:
			return false
		if not point.all(_number) or point[0] <= previous or not Vector3(point[1], point[2], point[3]).is_finite():
			return false
		# The simulation and the data pack can come from different terrain
		# bakes. Check against the installed water line to within 1 mm.
		var delta := Vector2(point[1], point[3]) - origin
		if previous < 0:
			if point[0] != 0 or not delta.is_zero_approx():
				return false
		else:
			var along := delta.dot(axis)
			if along <= distance or absf(delta.cross(axis)) > 0.001:
				return false
			distance = along
			var cell: float = along / shore.spacing
			if cell >= shore.surface.size() - 1:
				return false
			var i := floori(cell)
			if absf(lerpf(shore.surface[i], shore.surface[i + 1], cell - i) - point[2]) > 0.001:
				return false
		previous = point[0]
	return true
