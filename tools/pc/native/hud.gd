extends CanvasLayer

signal action(key: String)
signal scrub(slot: int)

const INK := Color("#0b2029")
const MINT := Color("#98ecd5")
const MUTED := Color("#bacbce")
var english := false
var regular := SystemFont.new()
var bold := SystemFont.new()
var buttons := {}
var text := {}
var slider: HSlider
var toast: Label
var timer: Timer
var lab: PanelContainer
var bars: Array[ColorRect] = []
var show_lab := false
var has_runtime := false
var busy := false
var day_offset := 0
var wage := 12000
var resident := 0
var meter: ProgressBar

func t(ko: String, en: String) -> String:
	return en if english else ko

func _ready() -> void:
	regular.font_names = PackedStringArray(["Malgun Gothic", "Apple SD Gothic Neo", "Noto Sans CJK KR", "Noto Sans KR"])
	bold.font_names = regular.font_names
	bold.font_weight = 700
	timer = Timer.new()
	timer.one_shot = true
	add_child(timer)
	timer.timeout.connect(func(): toast.text = "")
	build()

func _style(bg: Color, pad: int, radius: int) -> StyleBoxFlat:
	var s := StyleBoxFlat.new()
	s.bg_color = bg
	s.set_corner_radius_all(radius)
	s.content_margin_left = pad
	s.content_margin_right = pad
	s.content_margin_top = pad * 0.67
	s.content_margin_bottom = pad * 0.67
	return s

func _box(parent: Node, vertical := false, gap := 8) -> BoxContainer:
	var b: BoxContainer = VBoxContainer.new() if vertical else HBoxContainer.new()
	b.add_theme_constant_override("separation", gap)
	parent.add_child(b)
	return b

func _label(parent: Node, value: String, size: int, color := Color.WHITE, heavy := false) -> Label:
	var item := Label.new()
	item.text = value
	item.add_theme_font_override("font", bold if heavy else regular)
	item.add_theme_font_size_override("font_size", size)
	item.add_theme_color_override("font_color", color)
	parent.add_child(item)
	return item

func _panel(anchor: int, x: int, y: int, pad := 16) -> PanelContainer:
	var p := PanelContainer.new()
	add_child(p)
	p.add_theme_stylebox_override("panel", _style(Color("#0a2029ec"), pad, 16))
	p.set_anchors_and_offsets_preset(anchor)
	if anchor in [Control.PRESET_TOP_RIGHT, Control.PRESET_BOTTOM_RIGHT]:
		p.grow_horizontal = Control.GROW_DIRECTION_BEGIN
	if anchor in [Control.PRESET_BOTTOM_LEFT, Control.PRESET_BOTTOM_RIGHT, Control.PRESET_BOTTOM_WIDE]:
		p.grow_vertical = Control.GROW_DIRECTION_BEGIN
	p.offset_left += x
	p.offset_right += x
	p.offset_top += y
	p.offset_bottom += y
	if anchor == Control.PRESET_BOTTOM_WIDE:
		p.offset_right = -x
	return p

func _button(parent: Node, key: String, value: String) -> Button:
	var b := Button.new()
	b.text = value
	b.mouse_default_cursor_shape = Control.CURSOR_POINTING_HAND
	b.custom_minimum_size = Vector2(64, 42)
	b.add_theme_font_override("font", bold)
	b.add_theme_font_size_override("font_size", 16)
	b.add_theme_stylebox_override("normal", _style(Color("#233d48"), 14, 10))
	b.add_theme_stylebox_override("hover", _style(Color("#355666"), 14, 10))
	b.add_theme_stylebox_override("pressed", _style(MINT, 14, 10))
	b.add_theme_color_override("font_color", Color.WHITE)
	b.add_theme_color_override("font_pressed_color", INK)
	b.pressed.connect(func(): action.emit(key))
	parent.add_child(b)
	buttons[key] = b
	return b

func _select(key: String, selected: bool) -> void:
	var b: Button = buttons[key]
	b.add_theme_stylebox_override("normal", _style(MINT if selected else Color("#233d48"), 14, 10))
	b.add_theme_color_override("font_color", INK if selected else Color.WHITE)

func build() -> void:
	for child in get_children():
		if child != timer:
			remove_child(child)
			child.queue_free()
	buttons.clear()
	text.clear()
	var brand := _box(_panel(Control.PRESET_TOP_LEFT, 30, 26, 20), false, 21)
	_label(brand, "KO-OP", 28, MINT, true)
	var place := _box(brand, true, 1)
	text.title = _label(place, "", 21, Color.WHITE, true)
	_label(place, t("서울 강북구   /   PC 검증판", "Gangbuk-gu, Seoul   /   PC preview"), 14, MUTED)
	var nav := _box(_panel(Control.PRESET_TOP_RIGHT, -30, 26, 10))
	_button(nav, "city", t("도시 탐사", "Explore"))
	_button(nav, "lab", t("시민과 경제", "People and economy"))
	if has_runtime:
		_button(nav, "shore", t("물수제비", "Skip stones"))
	_button(nav, "model", t("모델 비교", "Inspect"))
	_button(nav, "reset", t("시점 복원  R", "Reset  R"))
	_button(nav, "lang", t("EN", "KO"))
	_button(nav, "hide", t("숨김  F1", "Hide  F1"))

	_build_lab()
	var card := _box(_panel(Control.PRESET_BOTTOM_LEFT, 30, -122, 22), true, 6)
	text.tag = _label(card, "", 15, MINT, true)
	text.time = _label(card, "", 36, Color.WHITE, true)
	text.local = _label(card, "", 18)
	text.economy = _label(card, "", 16, MUTED)
	text.note = _label(card, "", 14, MUTED)
	var tools := _box(_panel(Control.PRESET_BOTTOM_RIGHT, -30, -122, 16), true, 8)
	toast = _label(tools, "", 15, MINT)
	toast.horizontal_alignment = HORIZONTAL_ALIGNMENT_RIGHT
	meter = ProgressBar.new()
	meter.show_percentage = false
	meter.max_value = 1
	meter.step = 0.001
	meter.custom_minimum_size = Vector2(0, 14)
	meter.add_theme_stylebox_override("background", _style(Color("#3a5560"), 0, 6))
	meter.add_theme_stylebox_override("fill", _style(MINT, 0, 6))
	tools.add_child(meter)
	var group := _box(tools)
	group.alignment = BoxContainer.ALIGNMENT_END
	_button(group, "copy", t("웹 위치 복사", "Copy web link"))
	_button(group, "paste", t("위치 붙여넣기", "Paste location"))
	_button(group, "stone", t("힘 모으기", "Wind up"))
	_button(group, "replay", t("다시 보기", "Replay"))
	_button(group, "other", t("현관 보기", "View entrance"))
	_button(group, "base", t("기본 모델", "Base"))
	_button(group, "detail", t("PC 자동 선택", "Best available"))
	text.help = _label(tools, "", 15, MUTED)

	var dock := _box(_panel(Control.PRESET_BOTTOM_WIDE, 30, -26, 17), false, 16)
	_button(dock, "play", t("재생", "Play"))
	_label(dock, "00:00", 15, MUTED)
	slider = HSlider.new()
	slider.min_value = 0
	slider.max_value = 47
	slider.step = 1
	slider.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	slider.size_flags_vertical = Control.SIZE_SHRINK_CENTER
	slider.tick_count = 9
	slider.mouse_default_cursor_shape = Control.CURSOR_POINTING_HAND
	slider.add_theme_stylebox_override("grabber_area", _style(MINT, 3, 4))
	slider.add_theme_stylebox_override("slider", _style(Color("#466471"), 3, 4))
	dock.add_child(slider)
	slider.value_changed.connect(func(v): scrub.emit(int(v)))
	_label(dock, "23:30", 15, MUTED)
	_button(dock, "weekday", t("평일", "Weekday"))
	_button(dock, "holiday", t("공휴일", "Holiday"))
	_button(dock, "policy", t("최저임금 12,000원 가정", "Test KRW 12,000/hour"))

func update_view(day: int, slot: int, sequence: Dictionary, econ: Dictionary, alternative: bool,
		playing: bool, inspect: bool, auto_best: bool, tier: String, entrance: bool, at_shore: bool) -> void:
	var s: Dictionary = sequence.samples[slot]
	_select("city", not inspect and not show_lab and not at_shore)
	if has_runtime:
		_select("shore", at_shore)
	meter.visible = at_shore
	buttons.stone.visible = at_shore
	buttons.replay.visible = at_shore
	_select("lab", show_lab)
	lab.visible = show_lab and not inspect
	if lab.visible:
		_update_lab(sequence, slot)
	_select("model", inspect)
	_select("weekday", day == 0)
	_select("holiday", day == 1)
	_select("policy", alternative)
	buttons.policy.text = t("최저임금 %s원 가정", "Test KRW %s/hour") % _won(sequence.wage)
	_select("base", not auto_best)
	_select("detail", auto_best)
	slider.set_value_no_signal(slot)
	buttons.play.text = t("정지", "Pause") if playing else t("재생", "Play")
	for key in ["copy", "paste"]:
		buttons[key].visible = not inspect and not at_shore
	for key in ["other", "base", "detail"]:
		buttons[key].visible = inspect
	buttons.other.text = t("보행등 보기", "View lamp") if entrance else t("현관 보기", "View entrance")
	var subject := t("공동현관", "Shared entrance") if entrance else t("산책로 보행등", "Path light")
	text.title.text = (subject if inspect else t("번동  /  우이천", "Beon-dong  /  Ui Stream"))
	var time := "%02d:%02d" % [int(s.kst.hour), int(round(s.kst.hour * 60)) % 60]
	text.tag.text = s.kst.date + "     /     KST"
	text.time.text = time
	var transit := 0
	for citizen in s.citizens:
		if citizen.activity == "TRANSIT":
			transit += 1
	text.local.text = t("야외 활동 표본 %d명     이동 중 %d명", "%d outdoors in sample     %d in transit") % [s.citizens.size(), transit]
	text.economy.text = t("최저임금 %s원     전국 실업률 %.2f%%", "Wage floor KRW %s/h     Unemployment %.2f%%") % [_won(econ.minWage), econ.unemployment]
	text.note.text = t("인근 야외 활동 표본과 전국 경제 모형 추정치", "Local sample, national economy estimates")
	if inspect:
		text.local.text = t("선택된 모델   ", "Active model   ") + tier.to_upper()
		var height := "5.6 m" if entrance else "84 cm"
		text.economy.text = t("지상 높이 %s     같은 바닥 기준점", "%s above ground, common pivot") % height
		text.note.text = t("예시 디자인, 선택 팩이 없으면 기본 모델 사용", "Illustrative design, optional pack with fallback")
		buttons.policy.visible = false
	else:
		buttons.policy.visible = true
	text.help.text = t("드래그로 회전    휠로 확대", "Drag to orbit    Wheel to zoom")
	if not inspect:
		text.help.text += t("    WASD 이동    Q/E 높이", "    WASD move    Q/E height")

func show_throw(stone, power: float) -> void:
	text.title.text = t("우이천 물수제비", "Ui Stream")
	meter.value = power
	var busy: bool = stone.waiting or stone.time >= 0
	buttons.stone.disabled = busy
	buttons.replay.disabled = busy or stone.wind >= 0 or stone.outcome.is_empty()
	buttons.stone.text = t("지금 던지기", "Release") if stone.wind >= 0 else t("힘 모으기", "Wind up")
	text.local.text = t("이 자리 최고 %d회     던진 돌 %d개", "Best here %d     Throws %d") % [stone.best, stone.throws]
	text.economy.text = t("막대가 다 찰 때 돌을 놓으세요", "Release at the top of the meter")
	text.note.text = t("이번 실행의 연습 기록, 보상 없음", "Practice this session, no rewards")
	text.help.text = t("Space 두 번    시작하고 던지기", "Press Space twice to wind up and release")
	if busy:
		text.economy.text = t("던지는 중", "Throwing") if stone.waiting else t("%d회 튀었습니다", "Skips   %d") % stone.visible_score
	elif not stone.outcome.is_empty() and stone.wind < 0:
		text.economy.text = t("마지막 기록 %d회     힘 %d%%", "Last   %d skips     Power %d%%") % [stone.outcome.n, roundi(stone.outcome.pw * 100)]

func notify(message: String) -> void:
	toast.text = message
	timer.start(4)

func _won(n: int) -> String:
	var digits := str(n)
	if digits.length() > 3:
		digits = digits.insert(digits.length() - 3, ",")
	return digits

func _build_lab() -> void:
	bars.clear()
	lab = _panel(Control.PRESET_TOP_LEFT, 30, 128, 20)
	var box := _box(lab, true, 10)
	var head := _box(box)
	text.who = _label(head, "", 18, Color.WHITE, true)
	text.who.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	_button(head, "next", t("다른 시민", "Next resident"))
	text.activity = _label(box, "", 16, MINT)
	var strip := _box(box, false, 1)
	for i in 48:
		var bar := ColorRect.new()
		bar.custom_minimum_size = Vector2(6, 16)
		bar.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		strip.add_child(bar)
		bars.append(bar)
	text.compare = _label(box, "", 15, MUTED)
	if has_runtime:
		var row := _box(box)
		_button(row, "earlier", t("전날", "Prev"))
		text.date = _label(row, "", 16, Color.WHITE, true)
		text.date.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		text.date.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
		_button(row, "later", t("다음 날", "Next"))
		row = _box(box)
		_button(row, "less", "-500")
		text.wage = _label(row, "", 16, Color.WHITE, true)
		text.wage.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		text.wage.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
		_button(row, "more", "+500")
		_button(box, "calculate", "")
		_label(box, t("임금 가정은 전국 경제에만 적용", "Wage affects the national model only"), 14, MUTED)
	else:
		_label(box, t("저장된 두 날짜 재생 전용", "Two precomputed dates available"), 14, MUTED)

func _update_lab(sequence: Dictionary, slot: int) -> void:
	var roles := {"WORKER": t("직장인", "Worker"), "STUDENT": t("학생", "Student"), "CHILD": t("어린이", "Child"),
		"RETIREE": t("은퇴자", "Retiree"), "HOMEMAKER": t("가사 전담", "Homemaker"),
		"SHOPKEEPER": t("상점 주인", "Shopkeeper"), "NIGHT": t("야간 근무자", "Night worker")}
	var names := {"HOME": t("집", "Home"), "WORK": t("근무", "Work"), "SCHOOL": t("학교", "School"),
		"TRANSIT": t("이동", "Travel"), "OUT": t("외출", "Out")}
	var colors := {"HOME": "#455e71", "WORK": "#74bfc4", "TRANSIT": "#f5c170",
		"OUT": "#83d2a9", "SCHOOL": "#b4a4e2"}
	var row: Dictionary = sequence.residents[resident % sequence.residents.size()]
	text.who.text = "%s   #%s" % [roles[row.role], row.id.get_slice(":", 2)]
	var activity: String = row.activity[slot]
	var label: String = names[activity]
	for i in 48:
		bars[i].color = Color.WHITE if i == slot else Color(colors[row.activity[i]])
		bars[i].tooltip_text = "%02d:%02d   %s" % [i / 2, i % 2 * 30, names[row.activity[i]]]
	for i in range(slot + 1, 48):
		if row.activity[i] != activity:
			label += "    /    %02d:%02d   %s" % [i / 2, i % 2 * 30, names[row.activity[i]]]
			break
	text.activity.text = t("지금  ", "Now   ") + label
	text.compare.text = t("실업률    기준 %.2f%%    가정 %.2f%%", "Unemployment   %.2f%%    Test %.2f%%") % [
		sequence.samples[slot].economy.unemployment, sequence.alternativeEconomy.unemployment]
	if has_runtime:
		var midnight: int = int(sequence.samples[0].utcMs) / 1000 + 32400
		text.date.text = Time.get_date_string_from_unix_time(midnight + (day_offset - int(sequence.offset)) * 86400)
		text.wage.text = t("최저임금 %s원", "KRW %s/hour") % _won(wage)
		buttons.calculate.text = t("계산 중", "Computing") if busy else t("하루 계산하기", "Simulate this day")
		for key in ["earlier", "later", "more", "less", "calculate"]:
			buttons[key].disabled = busy
		buttons.earlier.disabled = busy or day_offset <= -1
		buttons.later.disabled = busy or day_offset >= 365
		buttons.less.disabled = busy or wage <= 5000
		buttons.more.disabled = busy or wage >= 30000
