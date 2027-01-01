#pragma once
// One layout for Slate painting, pointer hit tests and headless checks.
// The simulation has no dependency on these screen coordinates.
#include <algorithm>
#include <array>
#include <cmath>
#include <cstdio>
#include <string>
#include <vector>

namespace KoopOverlay
{
enum class Action : unsigned char
{
    Empty, Explore, Lab, River, Inspect, Reset, Language, Hide, Copy, Paste,
    Charge, Replay, Other, Base, Auto, Play, Seek, Weekday, Holiday, Policy,
    Resident, Earlier, Later, Decrease, Increase, Calculate
};

struct State
{
    bool English = false, Lab = false, Studio = false, Entrance = false, Shore = false;
    bool Base = false, Playing = false, Alternative = false, Local = false, CanThrow = false;
    bool Computing = false, Pending = false, Winding = false, Flying = false;
    int Day = 0, Slot = 25, Offset = 0, Wage = 12000, TestWage = 12000;
    int MinWage = 0, Outdoors = 0, Transit = 0, Best = 0, Throws = 0, Skips = 0;
    float Meter = 0;
    double Baseline = 0, Estimate = 0;
    std::string Date, SelectedDate, Resident, Role, Tier, Notice;
    std::array<std::string, 48> Activities;
};

struct Rect
{
    int X, Y, Width, Height;
    bool Contains(float PX, float PY) const
    {
        return X <= PX && PX < X+Width && Y <= PY && PY < Y+Height;
    }
};

struct Element
{
    Rect Area;
    unsigned Colour;
    int Size = 0;
    bool Bold = false, Center = false;
    Action Key = Action::Empty;
    bool Enabled = true;
    std::string Text;
};

constexpr unsigned Ink = 0x0b2029, Mint = 0x98ecd5, Muted = 0xbacbce, White = 0xffffff;
constexpr unsigned Card = 0x0a2029, Button = 0x233d48, Hover = 0x355666;
constexpr float Width = 1440, Height = 900;

struct Scale
{
    float Zoom, Left, Top;
    Scale(float W, float H) : Zoom(std::min(W/Width, H/Height)),
        Left((W - Width*Zoom)/2), Top((H - Height*Zoom)/2) {}
};

struct Frame
{
    std::vector<Element> Items;
    Rect Track{};
    int Seek(float X) const
    {
        return std::clamp(int(std::round((X - Track.X)*47 / Track.Width)), 0, 47);
    }
    const Element* Hit(float X, float Y) const
    {
        const Element* Surface = nullptr;
        for (auto It = Items.rbegin(); It != Items.rend(); ++It)
            if (!It->Size && It->Area.Contains(X, Y))
            {
                if (It->Key != Action::Empty) return &*It;
                Surface = &*It;
            }
        return Surface;
    }
    void Fill(Rect Area, unsigned Colour, Action Key = Action::Empty, bool Enabled = true)
    {
        Items.push_back({Area, Colour, 0, false, false, Key, Enabled, {}});
    }
    void Label(Rect Area, const std::string& Text, int Size = 16, unsigned Colour = White,
               bool Bold = false, bool Center = false)
    {
        Items.push_back({Area, Colour, Size, Bold, Center, Action::Empty, true, Text});
    }
    void Control(Rect Area, Action Key, const std::string& Text, bool Selected = false, bool Enabled = true)
    {
        Fill(Area, Selected ? Mint : Button, Key, Enabled);
        Label({Area.X+7, Area.Y, Area.Width-14, Area.Height}, Text, 16,
              Enabled ? (Selected ? Ink : White) : 0x9aafb7, true, true);
    }
};

inline std::string Money(int Value)
{
    auto Digits = std::to_string(Value);
    if (Digits.size() > 3) Digits.insert(Digits.size()-3, ",");
    return Digits;
}

inline std::string Rate(double Value)
{
    char Text[32];
    std::snprintf(Text, sizeof Text, "%.2f%%", Value);
    return Text;
}

inline std::string Clock(int Index)
{
    char Text[24];
    std::snprintf(Text, sizeof Text, "%02d:%02d", Index / 2, (Index % 2)*30);
    return Text;
}

inline Frame Layout(const State& S)
{
    using A = Action;
    Frame F;
    F.Items.reserve(122);
    const bool En = S.English;
    const auto L = [En](const char* Ko, const char* Eng) -> std::string { return En ? Eng : Ko; };
    const auto Num = [](int X) { return std::to_string(X); };
    const int Brand = En ? 390 : 314;
    F.Fill({30,26,Brand,82}, Card);
    F.Label({50,36,96,60}, "KO-OP", 28, Mint, true);
    F.Label({162,36,Brand-146,34}, S.Studio ?
        (S.Entrance ? L("공동현관","Shared entrance") : L("산책로 보행등","Path light")) :
        (S.Shore ? L("우이천 물수제비","Ui Stream") : L("번동  /  우이천","Beon-dong  /  Ui Stream")), 21, White, true);
    F.Label({162,70,Brand-146,26}, L("서울 강북구   /   PC 검증판","Gangbuk-gu, Seoul   /   PC preview"), 14, Muted);

    // Keep the navigation right aligned in either locale, including replay-only installs.
    const int Widths[] = {En ? 98 : 94, En ? 204 : 118, En ? 126 : 98,
                          En ? 98 : 102, 126, 64, En ? 96 : 88};
    const A Links[] = {A::Explore, A::Lab, A::River, A::Inspect, A::Reset, A::Language, A::Hide};
    const std::string Labels[] = {L("도시 탐사","Explore"), L("시민과 경제","People and economy"),
        S.CanThrow ? L("물수제비","Skip stones") : L("강변","Riverbank"),
        L("모델 비교","Inspect"), L("시점 복원  R","Reset  R"), L("EN","KO"), L("숨김  F1","Hide  F1")};
    int X = 1410 - 20 - 6*8;
    for (int W : Widths) X -= W;
    F.Fill({X,26,1410-X,58}, Card);
    X += 10;
    for (int I = 0; I < 7; ++I)
    {
        const bool Selected = (I == 0 && !S.Studio && !S.Lab && !S.Shore) ||
            (I == 1 && S.Lab) || (I == 2 && S.Shore) || (I == 3 && S.Studio);
        F.Control({X,34,Widths[I],42}, Links[I], Labels[I], Selected);
        X += Widths[I]+8;
    }

    const int Summary = En ? 425 : 342;
    F.Fill({30,576,Summary,202}, Card);
    F.Label({52,591,Summary-44,25}, S.Date + "     /     KST", 15, Mint, true);
    F.Label({52,621,Summary-44,47}, Clock(S.Slot), 36, White, true);
    std::string Activity = En ? Num(S.Outdoors)+" outdoors in sample     "+Num(S.Transit)+" in transit" :
        "야외 활동 표본 "+Num(S.Outdoors)+"명     이동 중 "+Num(S.Transit)+"명";
    std::string Economy = En ? "Wage floor KRW "+Money(S.MinWage)+"/h     Unemployment " :
        "최저임금 "+Money(S.MinWage)+"원     전국 실업률 ";
    Economy += Rate(S.Alternative ? S.Estimate : S.Baseline);
    std::string Note = L("인근 야외 활동 표본과 전국 경제 모형 추정치","Local sample, national economy estimates");
    if (S.Studio)
    {
        Activity = L("선택된 모델   ","Active model   ") + S.Tier;
        Economy = std::string(S.Entrance ? "5.6 m" : "84 cm") + L("   지상 높이, 같은 바닥 기준점"," above ground, common pivot");
        Note = L("예시 디자인, 선택 팩이 없으면 기본 모델 사용","Illustrative design, optional pack with fallback");
    }
    else if (S.Shore && S.CanThrow)
    {
        Activity = En ? "Best here "+Num(S.Best)+"     Throws "+Num(S.Throws) :
            "이 자리 최고 "+Num(S.Best)+"회     던진 돌 "+Num(S.Throws)+"개";
        Economy = L("막대가 다 찰 때 돌을 놓으세요","Release at the top of the meter");
        if (S.Pending) Economy = L("던지는 중","Throwing");
        else if (S.Flying || (S.Throws && !S.Winding))
            Economy = (S.Flying ? L("튄 횟수   ","Skips   ") : L("마지막 기록   ","Last   ")) +
                Num(S.Skips) + L("회"," skips");
        Note = L("이번 실행의 연습 기록, 보상 없음","Practice this session, no rewards");
    }
    F.Label({52,678,Summary-44,27}, Activity, 18);
    F.Label({52,710,Summary-44,26}, Economy, 16, Muted);
    F.Label({52,741,Summary-44,23}, Note, 14, Muted);

    const bool Practice = S.Shore && S.CanThrow;
    const int Tools = S.Studio ? 464 : (En ? 452 : 374);
    const int Left = 1410-Tools;
    F.Fill({Left,Practice ? 620 : 646,Tools,Practice ? 158 : 132}, Card);
    F.Label({Left+16,Practice ? 630 : 656,Tools-32,24}, S.Notice, 15, Mint);
    std::string Help = L("드래그로 회전    휠로 확대","Drag to orbit    Wheel to zoom");
    if (S.Studio)
    {
        F.Control({Left+16,687,158,42}, A::Other, S.Entrance ? L("보행등 보기","View lamp") : L("현관 보기","View entrance"));
        F.Control({Left+182,687,98,42}, A::Base, L("기본 모델","Base"), S.Base);
        F.Control({Left+288,687,160,42}, A::Auto, L("PC 자동 선택","Best available"), !S.Base);
    }
    else if (Practice)
    {
        F.Fill({Left+16,662,Tools-32,14}, 0x3a5560);
        const int Bar = int(std::round(std::clamp(S.Meter, 0.f, 1.f)*(Tools-32)));
        if (Bar > 0) F.Fill({Left+16,662,Bar,14}, Mint);
        const bool Ready = !S.Flying && !S.Pending;
        F.Control({1106,687,152,42}, A::Charge, S.Winding ? L("지금 던지기","Release") : L("힘 모으기","Wind up"), false, Ready);
        F.Control({1266,687,128,42}, A::Replay, L("다시 보기","Replay"), false, Ready && !S.Winding && S.Throws > 0);
        Help = L("Space 두 번    시작하고 던지기","Press Space twice to wind up and release");
    }
    else if (S.Shore)
        Help = L("강변 보기    1 도시로 돌아가기","Riverbank view    1 Return to the city");
    else
    {
        F.Control({1066,687,154,42}, A::Copy, L("웹 위치 복사","Copy web link"));
        F.Control({1228,687,166,42}, A::Paste, L("위치 붙여넣기","Paste location"));
        Help = L("드래그로 회전    휠로 확대    WASD 이동    Q/E 높이","Drag to look    Wheel to zoom    WASD move    Q/E height");
    }
    F.Label({Left+16,739,Tools-32,26}, Help, 15, Muted);

    F.Fill({30,808,1380,66}, Card);
    F.Control({47,820,86,42}, A::Play, S.Playing ? L("정지","Pause") : L("재생","Play"));
    F.Label({144,820,56,42}, "00:00", 15, Muted);
    const int Right = S.Studio ? 1107 : (En ? 859 : 886);
    F.Track = {206,820,Right-206,42};
    F.Fill(F.Track, Card, A::Seek);
    F.Fill({206,839,F.Track.Width,4}, 0x466471);
    const int Cursor = 206 + int(std::round(F.Track.Width*S.Slot/47.));
    if (Cursor > 206) F.Fill({206,839,Cursor-206,4}, Mint);
    F.Fill({Cursor-7,834,14,14}, White);
    F.Label({Right+18,820,56,42}, "23:30", 15, Muted);
    F.Control({Right+78,820,96,42}, A::Weekday, L("평일","Weekday"), S.Day == 0, !S.Computing);
    F.Control({Right+182,820,102,42}, A::Holiday, L("공휴일","Holiday"), S.Day == 1, !S.Computing);
    if (!S.Studio)
    {
        const std::string Test = En ? "Test KRW "+Money(S.TestWage)+"/hour" : "최저임금 "+Money(S.TestWage)+"원 가정";
        F.Control({Right+292,820,1393-Right-292,42}, A::Policy, Test, S.Alternative);
    }
    if (!S.Lab) return F;
    F.Fill({30,128,378,S.Local ? 354 : 198}, Card);
    const std::string Role = S.Role == "WORKER" ? L("직장인","Worker") :
        S.Role == "STUDENT" ? L("학생","Student") : S.Role == "CHILD" ? L("어린이","Child") :
        S.Role == "RETIREE" ? L("은퇴자","Retiree") : S.Role == "HOMEMAKER" ? L("가사 전담","Homemaker") :
        S.Role == "SHOPKEEPER" ? L("상점 주인","Shopkeeper") : S.Role == "NIGHT" ? L("야간 근무자","Night worker") :
        L("시민","Resident");
    F.Label({50,142,200,42}, Role+"   #"+S.Resident, 18, White, true);
    F.Control({260,142,128,42}, A::Resident, L("다른 시민","Next resident"));
    const auto Name = [&L](const std::string& V)
    {
        if (V == "WORK") return L("근무","Work");
        if (V == "SCHOOL") return L("학교","School");
        if (V == "TRANSIT") return L("이동","Travel");
        if (V == "OUT") return L("외출","Out");
        return L("집","Home");
    };
    std::string Plan = L("지금  ","Now   ") + Name(S.Activities[S.Slot]);
    for (int I = S.Slot+1; I < 48; ++I)
        if (S.Activities[I] != S.Activities[S.Slot])
        {
            Plan += "    /    "+Clock(I)+"   "+Name(S.Activities[I]);
            break;
        }
    F.Label({50,192,338,28}, Plan, 16, Mint);
    for (int I = 0; I < 48; ++I)
    {
        const auto& Act = S.Activities[I];
        F.Fill({50+I*7,227,6,16}, I == S.Slot ? White : Act == "WORK" ? 0x74bfc4 :
            Act == "TRANSIT" ? 0xf5c170 : Act == "OUT" ? 0x83d2a9 : Act == "SCHOOL" ? 0xb4a4e2 : 0x455e71);
    }
    F.Label({50,250,338,24}, L("실업률    기준 ","Unemployment   ")+Rate(S.Baseline)+L("    가정 ","    Test ")+Rate(S.Estimate), 15, Muted);
    if (!S.Local)
    {
        F.Label({50,286,338,24}, L("저장된 두 날짜 재생 전용","Two precomputed dates available"), 14, Muted);
        return F;
    }
    F.Control({50,283,87,42}, A::Earlier, L("전날","Prev"), false, !S.Computing && S.Offset > -1);
    F.Control({301,283,87,42}, A::Later, L("다음 날","Next"), false, !S.Computing && S.Offset < 365);
    F.Label({141,283,156,42}, S.SelectedDate, 16, White, true, true);
    F.Control({50,335,78,42}, A::Decrease, "-500", false, !S.Computing && S.Wage > 5000);
    F.Control({310,335,78,42}, A::Increase, "+500", false, !S.Computing && S.Wage < 30000);
    F.Label({132,335,174,42}, En ? "KRW "+Money(S.Wage)+"/hour" : "최저임금 "+Money(S.Wage)+"원", 16, White, true, true);
    F.Control({50,387,338,42}, A::Calculate,
        S.Computing ? L("계산 중","Computing") : L("하루 계산하기","Simulate this day"), false, !S.Computing);
    F.Label({50,438,338,26}, L("임금 가정은 전국 경제에만 적용","Wage affects the national model only"), 14, Muted);
    return F;
}
}
