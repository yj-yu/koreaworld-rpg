#include "KoopGameMode.h"
#include "KoopSkips.h"
#include "KoopOverlay.h"

#include "Brushes/SlateRoundedBoxBrush.h"
#include "Dom/JsonObject.h"
#include "Engine/Engine.h"
#include "Engine/GameViewportClient.h"
#include "Fonts/FontMeasure.h"
#include "Framework/Application/SlateApplication.h"
#include "GameFramework/Pawn.h"
#include "HAL/PlatformTime.h"
#include "InputCoreTypes.h"
#include "Rendering/DrawElementTypes.h"
#include "Rendering/SlateLayoutTransform.h"
#include "Rendering/SlateRenderer.h"
#include "Styling/CoreStyle.h"
#include "Widgets/SLeafWidget.h"

class SKoopPanel final : public SLeafWidget
{
public:
    SLATE_BEGIN_ARGS(SKoopPanel) {}
        SLATE_ARGUMENT(AKoopController*, Owner)
    SLATE_END_ARGS()

    void Construct(const FArguments& Args) { Owner = Args._Owner; }
    void Update(KoopOverlay::Frame&& Next)
    {
        Content = MoveTemp(Next);
        Invalidate(EInvalidateWidgetReason::Paint);
    }

    virtual FVector2D ComputeDesiredSize(float) const override
    {
        return FVector2D(KoopOverlay::Width, KoopOverlay::Height);
    }

    virtual int32 OnPaint(const FPaintArgs&, const FGeometry& Geometry, const FSlateRect&,
                          FSlateWindowElementList& List, int32 Layer, const FWidgetStyle&, bool) const override
    {
        using namespace KoopOverlay;
        const auto Bounds = Geometry.GetLocalSize();
        const Scale Fit(Bounds.X, Bounds.Y);
        if (Fit.Zoom <= 0.f) return Layer;
        const auto Measure = FSlateApplication::Get().GetRenderer()->GetFontMeasureService();
        static const FSlateRoundedBoxBrush Large(FLinearColor::White, 16.f, FVector2f(32,32));
        static const FSlateRoundedBoxBrush Small(FLinearColor::White, 9.f, FVector2f(18,18));
        static const FSlateRoundedBoxBrush Dot(FLinearColor::White, 7.f, FVector2f(14,14));
        static const auto* Flat = FCoreStyle::Get().GetBrush(TEXT("WhiteBrush"));
        for (const auto& Item : Content.Items)
        {
            const auto B = Item.Area;
            const bool bControl = Item.Key != Action::Empty && Item.Key != Action::Seek;
            const unsigned RGB = bControl && Item.Key == Hot && Item.Enabled && Item.Colour == KoopOverlay::Button ? Hover : Item.Colour;
            const auto Colour = FLinearColor::FromSRGBColor(FColor(uint8(RGB>>16),uint8(RGB>>8),uint8(RGB),
                RGB == Card ? 236 : 255));
            float X = Fit.Left + B.X*Fit.Zoom, Y = Fit.Top + B.Y*Fit.Zoom;
            if (!Item.Size)
            {
                if (Item.Key == Action::Seek) continue;
                const FSlateBrush* Brush = Flat;
                if (RGB == Card) Brush = &Large;
                else if (bControl) Brush = &Small;
                else if (B.Height == 14) Brush = &Dot;
                FSlateDrawElement::MakeBox(List, ++Layer, Geometry.ToPaintGeometry(
                    FVector2f(B.Width, B.Height), FSlateLayoutTransform(Fit.Zoom, FVector2f(X,Y))),
                    Brush, ESlateDrawEffect::None, Colour);
                continue;
            }
            if (Item.Text.empty()) continue;
            const FString Line(UTF8_TO_TCHAR(Item.Text.c_str()));
            const auto Font = FCoreStyle::GetDefaultFontStyle(Item.Bold ? TEXT("Bold") : TEXT("Regular"),
                FMath::RoundToInt(Item.Size * .75f));
            const auto Extent = Measure->Measure(FStringView(Line), Font, 1.f);
            // Only fit within the reserved text area. Resizing the window or a
            // different system fallback font must never move the hit target.
            const float Size = Fit.Zoom * FMath::Min(1.f, FMath::Min(
                float(B.Width) / FMath::Max(1.f, float(Extent.X)),
                float(B.Height) / FMath::Max(1.f, float(Extent.Y))));
            if (Item.Center) X += (B.Width*Fit.Zoom-Extent.X*Size)*.5f;
            Y += (B.Height*Fit.Zoom-Extent.Y*Size)*.5f;
            FSlateDrawElement::MakeText(List, ++Layer, Geometry.ToPaintGeometry(
                FVector2f(Extent.X, Extent.Y), FSlateLayoutTransform(Size, FVector2f(X,Y))),
                Line, Font, ESlateDrawEffect::None, Colour);
        }
        return Layer;
    }

    virtual FReply OnMouseButtonDown(const FGeometry& G, const FPointerEvent& E) override
    {
        if (!Owner.IsValid() || E.GetEffectingButton() != EKeys::LeftMouseButton) return FReply::Unhandled();
        float X = 0;
        const auto* Target = Locate(G, E, X);
        if (!Target)
        {
            bOrbit = true;
            return FReply::Handled().CaptureMouse(SharedThis(this));
        }
        if (!Target->Enabled || Target->Key == KoopOverlay::Action::Empty) return FReply::Handled();
        // The action can synchronously replace the layout, invalidating Target.
        const auto Key = Target->Key;
        bSeek = Key == KoopOverlay::Action::Seek;
        Owner->PanelAction(Key, bSeek ? Content.Seek(X) : 0);
        if (bSeek) return FReply::Handled().CaptureMouse(SharedThis(this));
        return FReply::Handled();
    }

    virtual FReply OnMouseButtonUp(const FGeometry&, const FPointerEvent& E) override
    {
        if (E.GetEffectingButton() != EKeys::LeftMouseButton || !HasMouseCapture()) return FReply::Unhandled();
        bSeek = bOrbit = false;
        return FReply::Handled().ReleaseMouseCapture();
    }

    virtual void OnMouseCaptureLost(const FCaptureLostEvent& Event) override
    {
        bSeek = bOrbit = false;
        SLeafWidget::OnMouseCaptureLost(Event);
    }

    virtual FReply OnMouseMove(const FGeometry& G, const FPointerEvent& E) override
    {
        if (!Owner.IsValid()) return FReply::Unhandled();
        float X = 0;
        const auto* Target = Locate(G, E, X);
        const auto Next = Target && Target->Enabled ? Target->Key : KoopOverlay::Action::Empty;
        if (Hot != Next)
        {
            Hot = Next;
            Invalidate(EInvalidateWidgetReason::Paint);
        }
        if (!HasMouseCapture()) return FReply::Unhandled();
        if (bSeek) Owner->PanelAction(KoopOverlay::Action::Seek, Content.Seek(X));
        if (bOrbit) Owner->Look(E.GetCursorDelta().X, E.GetCursorDelta().Y);
        return FReply::Handled();
    }

    virtual FReply OnMouseWheel(const FGeometry&, const FPointerEvent& E) override
    {
        if (!Owner.IsValid() || Owner->bShore) return FReply::Unhandled();
        Owner->Lens = FMath::Clamp(Owner->Lens - E.GetWheelDelta()*4.f, 18.f, 100.f);
        Owner->FOV(Owner->Lens);
        return FReply::Handled();
    }

    virtual FCursorReply OnCursorQuery(const FGeometry&, const FPointerEvent&) const override
    {
        return FCursorReply::Cursor(Hot == KoopOverlay::Action::Empty ? EMouseCursor::Default : EMouseCursor::Hand);
    }

private:
    const KoopOverlay::Element* Locate(const FGeometry& G, const FPointerEvent& E, float& X) const
    {
        const auto Size = G.GetLocalSize();
        const KoopOverlay::Scale Fit(Size.X, Size.Y);
        if (Fit.Zoom <= 0) return nullptr;
        const auto P = G.AbsoluteToLocal(E.GetScreenSpacePosition());
        X = (P.X - Fit.Left)/Fit.Zoom;
        return Content.Hit(X, (P.Y - Fit.Top)/Fit.Zoom);
    }
    TWeakObjectPtr<AKoopController> Owner;
    KoopOverlay::Frame Content;
    KoopOverlay::Action Hot = KoopOverlay::Action::Empty;
    bool bSeek = false;
    bool bOrbit = false;
};

void AKoopController::CreatePanel()
{
    if (!GEngine || !GEngine->GameViewport) return;
    SAssignNew(Panel, SKoopPanel).Owner(this);
    GEngine->GameViewport->AddViewportWidgetContent(Panel.ToSharedRef(), 15);
}

void AKoopController::EndPlay(const EEndPlayReason::Type Reason)
{
    Realtime.Reset();
    DisconnectLocalGame();
    if (Panel && GEngine && GEngine->GameViewport)
        GEngine->GameViewport->RemoveViewportWidgetContent(Panel.ToSharedRef());
    Panel.Reset();
    Super::EndPlay(Reason);
}

void AKoopController::ShowPanelError(const FString& Message)
{
    if (!Panel) return;
    KoopOverlay::Frame F;
    F.Fill({170,382,1100,136}, KoopOverlay::Card);
    F.Label({202,401,1036,38}, bEnglish ? "KO-OP    Scene unavailable" : "KO-OP    장면을 열 수 없습니다",
        23, KoopOverlay::Mint, true);
    F.Label({202,450,1036,36}, TCHAR_TO_UTF8(*Message), 18);
    Panel->SetVisibility(EVisibility::Visible);
    Panel->Update(MoveTemp(F));
}

void AKoopController::Look(float X, float Y)
{
    APawn* Pawn = GetPawn();
    if (!Pawn || bShore || !bLoaded) return;
    const FRotator R = GetControlRotation().GetNormalized();
    const FRotator Next(FMath::Clamp(R.Pitch - Y*.17, -86., 86.), R.Yaw + X*.17, 0.);
    if (bStudio)
    {
        const double Radius = FVector::Distance(Pawn->GetActorLocation(), Focus);
        Pawn->SetActorLocation(Focus - Next.Vector()*Radius);
    }
    SetControlRotation(Next);
}

void AKoopController::PanelAction(KoopOverlay::Action Key, int32 Index)
{
    if (!bLoaded || bVerify || bMeasure || !ReviewDirectory.IsEmpty()) return;
    using A = KoopOverlay::Action;
    switch (Key)
    {
    case A::Hide:
        if (Panel)
        {
            const bool Show = Panel->GetVisibility() == EVisibility::Collapsed;
            Panel->SetVisibility(Show ? EVisibility::Visible : EVisibility::Collapsed);
            bShowMouseCursor = Show;
            if (Show) SetInputMode(FInputModeGameAndUI().SetHideCursorDuringCapture(false)
                .SetLockMouseToViewportBehavior(EMouseLockMode::DoNotLock));
            else SetInputMode(FInputModeGameOnly());
        }
        return;
    case A::Language:
        bEnglish = !bEnglish;
        NoticeTime = 0;
        break;
    case A::Reset: ResetView(); break;
    case A::River:
        if (!PrepareShore()) { Fail(TEXT("Missing riverbank data")); return; }
        bLab = bStudio = bPlaying = false;
        bShore = true;
        Lens = 76.f;
        FOV(Lens);
        ResetView();
        UpdateView();
        return;
    case A::Explore:
    case A::Lab:
    case A::Inspect:
    case A::Other:
    {
        const bool bJump = bStudio || bShore || Key == A::Inspect;
        bShore = false;
        bLab = Key == A::Lab && !bLab;
        bStudio = Key == A::Inspect || Key == A::Other;
        bEntrance = Key == A::Other ? !bEntrance : (Key == A::Inspect && Index == 1);
        ResetThrow();
        if (bJump) ResetView();
        UpdateView();
        return;
    }
    case A::Copy:
    case A::Paste: ChangeLocation(Key == A::Copy); break;
    case A::Charge: Toss(false); break;
    case A::Replay: Toss(true); break;
    case A::Base:
    case A::Auto:
        if (bBase != (Key == A::Base)) ToggleModels();
        return;
    case A::Play:
        bPlaying = !bPlaying;
        Playback = 0;
        break;
    case A::Seek:
        bPlaying = false;
        Slot = FMath::Clamp(Index, 0, 47);
        TimeChange();
        return;
    case A::Holiday:
    case A::Weekday:
        if (bBusy) return;
        Day = Key == A::Holiday ? 1 : 0;
        StagedDay = Sequence()->GetIntegerField(TEXT("offset"));
        StagedWage = Sequence()->GetIntegerField(TEXT("wage"));
        TimeChange();
        return;
    case A::Policy: bAlternative = !bAlternative; break;
    case A::Resident:
        if (bStudio || bShore || !bLab) PanelAction(A::Lab);
        else Person = (Person + 1) % Sequence()->GetArrayField(TEXT("residents")).Num();
        break;
    case A::Earlier:
    case A::Later:
        if (bBusy || LocalRuntime.IsEmpty()) return;
        StagedDay = FMath::Clamp(StagedDay + (Key == A::Later ? 1 : -1), -1, 365);
        break;
    case A::Decrease:
    case A::Increase:
        if (bBusy || LocalRuntime.IsEmpty()) return;
        StagedWage = FMath::Clamp(StagedWage + (Key == A::Increase ? 500 : -500), 5000, 30000);
        break;
    case A::Calculate: CalculateDay(); return;
    case A::Empty: return;
    }
    RefreshText();
}

void AKoopController::RefreshText()
{
    if (!Panel || !bLoaded) return;
    const auto Utf8 = [](const FString& S) { return std::string(TCHAR_TO_UTF8(*S)); };
    const auto Seq = Sequence();
    const auto Sample = Seq->GetArrayField(TEXT("samples"))[Slot]->AsObject();
    const auto Economy = Sample->GetObjectField(TEXT("economy"));
    const auto Test = Seq->GetObjectField(TEXT("alternativeEconomy"));
    KoopOverlay::State View;
    View.English = bEnglish;
    View.Studio = bStudio;
    View.Entrance = bEntrance;
    View.Lab = bLab;
    View.Shore = bShore;
    View.Base = bBase;
    View.Playing = bPlaying;
    View.Alternative = bAlternative;
    View.Local = !LocalRuntime.IsEmpty();
    View.CanThrow = !SkipTable.IsEmpty();
    View.Computing = bBusy;
    View.Day = Day;
    View.Slot = Slot;
    View.Date = Utf8(Sample->GetObjectField(TEXT("kst"))->GetStringField(TEXT("date")));
    View.TestWage = Seq->GetIntegerField(TEXT("wage"));
    View.MinWage = (bAlternative ? Test : Economy)->GetIntegerField(TEXT("minWage"));
    View.Baseline = Economy->GetNumberField(TEXT("unemployment"));
    View.Estimate = Test->GetNumberField(TEXT("unemployment"));
    if (NoticeTime > 0) View.Notice = Utf8(Notice);
    if (bStudio) View.Tier = Utf8((bEntrance ? EntranceTier : LampTier).ToUpper());
    else if (bShore && View.CanThrow)
    {
        View.Flying = Flight >= 0;
        View.Winding = Wind >= 0;
        View.Throws = Throws;
        View.Best = Best;
        View.Skips = FMath::Max(0, Contacts.Num()-2);
        if (View.Flying)
        {
            View.Skips = 0;
            for (int32 I = 1; I < Contacts.Num()-1; ++I)
                if (Flight >= Contacts[I].W) ++View.Skips;
        }
        if (View.Winding)
        {
            const int32 Millis = FMath::RoundToInt((FPlatformTime::Seconds()-Wind)*1000.);
            KoopSkips::Result Meter{};
            if (KoopSkips::Resolve(SkipTable.GetData(), SkipTable.Num(), Millis, 0, false, 0, 0, Meter))
                View.Meter = float(Meter.Power);
        }
    }
    else
    {
        const auto& Outdoor = Sample->GetArrayField(TEXT("citizens"));
        View.Outdoors = Outdoor.Num();
        for (const auto& Citizen : Outdoor)
            if (Citizen->AsObject()->GetStringField(TEXT("activity")) == TEXT("TRANSIT")) ++View.Transit;
    }
    if (bLab)
    {
        const auto& People = Seq->GetArrayField(TEXT("residents"));
        const auto Row = People[Person % People.Num()]->AsObject();
        FString ID = Row->GetStringField(TEXT("id"));
        ID.RemoveFromStart(TEXT("sample:2026:"));
        View.Resident = Utf8(ID);
        View.Role = Utf8(Row->GetStringField(TEXT("role")));
        const auto& Acts = Row->GetArrayField(TEXT("activity"));
        for (int32 I = 0; I < 48; ++I) View.Activities[I] = Utf8(Acts[I]->AsString());
        View.Offset = StagedDay;
        View.Wage = StagedWage;
        const auto First = Seq->GetArrayField(TEXT("samples"))[0]->AsObject();
        const int64 Midnight = int64(First->GetNumberField(TEXT("utcMs")) / 1000.) + 9*3600;
        const int32 Days = StagedDay - Seq->GetIntegerField(TEXT("offset"));
        View.SelectedDate = Utf8(FDateTime::FromUnixTimestamp(Midnight + Days*86400).ToString(TEXT("%Y-%m-%d")));
    }
    Panel->Update(KoopOverlay::Layout(View));
}
