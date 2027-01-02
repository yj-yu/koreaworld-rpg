#pragma once

#include "CoreMinimal.h"
#include "Components/InstancedStaticMeshComponent.h"
#include "Components/PointLightComponent.h"
#include "Dom/JsonObject.h"
#include "Engine/GameViewportClient.h"
#include "Engine/World.h"
#include "GameFramework/Actor.h"
#include "Misc/CommandLine.h"
#include "Misc/Parse.h"
#include "Styling/CoreStyle.h"
#include "Widgets/Layout/SBorder.h"
#include "Widgets/Layout/SBox.h"
#include "Widgets/Text/STextBlock.h"
#include "KoopLayers.h"
#include "KoopTreads.h"

// Borrow two already staged components. No extra draw of the closed door,
// no second room, no physics scene and no changes to a team override.
// Keep the live acknowledgement weak and publish it only at tile commit.
struct FKoopPassageLayer
{
    using FSample=KoopLayers::Passage;
    using FPart=TWeakObjectPtr<UInstancedStaticMeshComponent>;
    using FObject=TSharedPtr<FJsonObject>;
    using FRows=TArray<TSharedPtr<FJsonValue>>;
    FPart Leaf[2];
    FTransform Site;
    FVector Pin[2],Lamp;
    float Reach=0.f;
    FKoopTreads Treads;
    FSample Previous;
    TWeakObjectPtr<UPointLightComponent> Pool;
    FObject Text;
    TWeakObjectPtr<UGameViewportClient> Client;
    TSharedPtr<SWidget> Guide;
    uint32 Shown=0;

    static const TCHAR* Id() { return TEXT("models/procedural/seokjojeon"); }
    static bool Point(const FRows* Values,FVector& Out)
    {
        if (!Values || Values->Num()!=3) return false;
        for (int32 K=0;K<3;++K)
        {
            const auto& Value=(*Values)[K];
            double X;
            if (!Value || !Value->TryGetNumber(X) || !(FMath::Abs(X)<8000.)) return false;
            Out[K]=X;
        }
        return true;
    }
    bool Ready() const
    {
        for (const auto& Batch:Leaf)
            if (!Batch.IsValid() || !Batch->IsRegistered() || !Batch->GetStaticMesh() ||
                Batch->GetInstanceCount()!=1) return false;
        return true;
    }
    bool Read(const FJsonObject& Variant,const TArray<FPart>& Batches,const FTransform& Placement)
    {
        const FObject *Survey=nullptr,*Door=nullptr,*Languages=nullptr,*Lines=nullptr;
        const FRows *Parts=nullptr,*Pins=nullptr,*Position=nullptr;
        double Distance;
        const TCHAR* Lang=FParse::Param(FCommandLine::Get(),TEXT("KoopEnglish")) ? TEXT("en") : TEXT("ko");
        if (!Variant.TryGetObjectField(TEXT("palaceSurvey"),Survey) || !Survey || !*Survey ||
            !(*Survey)->TryGetObjectField(TEXT("entrance"),Door) || !Door || !*Door ||
            !(*Door)->TryGetObjectField(TEXT("captions"),Languages) || !Languages || !*Languages ||
            !(*Languages)->TryGetObjectField(Lang,Lines) || !Lines || !*Lines ||
            !(*Door)->TryGetNumberField(TEXT("reach"),Distance) || !(Distance>0 && Distance<=2400) ||
            !(*Door)->TryGetArrayField(TEXT("lamp"),Position) || !Point(Position,Lamp) ||
            !(*Door)->TryGetArrayField(TEXT("hinges"),Pins) || !Pins || Pins->Num()!=2 ||
            !Variant.TryGetArrayField(TEXT("parts"),Parts) || !Parts ||
            Batches.Num()<3 || Batches.Num()!=Parts->Num()) return false;
        for (const TCHAR* Key:{TEXT("title"),TEXT("story"),TEXT("climb"),TEXT("approach"),
            TEXT("pass"),TEXT("open"),TEXT("close"),TEXT("hide"),TEXT("read")})
        {
            FString Line;
            if (!(*Lines)->TryGetStringField(Key,Line) || Line.IsEmpty() || Line.Len()>300) return false;
        }
        for (int32 I=0;I<2;++I)
        {
            const int32 Index=Parts->Num()-2+I;
            const auto& Part=(*Parts)[Index];
            const auto& Hinge=(*Pins)[I];
            const FObject* Item=nullptr;
            FString Name;
            if (!Part || !Part->TryGetObject(Item) || !Item || !*Item ||
                !(*Item)->TryGetStringField(TEXT("sourceNode"),Name) ||
                Name!=(I ? TEXT("palace-door-right-seokjojeon") : TEXT("palace-door-left-seokjojeon")) ||
                !Hinge || !Hinge->TryGetArray(Position) || !Point(Position,Pin[I])) return false;
            Leaf[I]=Batches[Index];
        }
        const double Span=FVector::Dist(Pin[0],Pin[1]);
        if (!(Span>120. && Span<500. && Pin[0].Y<Pin[1].Y && FMath::Abs(Pin[0].Z-Pin[1].Z)<.1)) return false;
        const FObject* Grounds=nullptr;
        if ((*Survey)->TryGetObjectField(TEXT("grounds"),Grounds) && Grounds && *Grounds &&
            (*Grounds)->HasField(TEXT("flight")))
        {
            const FRows* Flight=nullptr;
            if (!(*Grounds)->TryGetArrayField(TEXT("flight"),Flight) || !Flight ||
                Flight->Num()>FKoopTreads::Capacity) return false;
            for (const auto& Row:*Flight)
            {
                const FRows* Pair=nullptr;
                double Edge,Height;
                if (!Row || !Row->TryGetArray(Pair) || !Pair || Pair->Num()!=2 || !(*Pair)[0] || !(*Pair)[1] ||
                    !(*Pair)[0]->TryGetNumber(Edge) || !(*Pair)[1]->TryGetNumber(Height) ||
                    !Treads.Append(Edge,Height)) return false;
            }
            if (!Treads.Valid()) return false;
        }
        Site=Placement;
        Reach=float(Distance);
        Text=*Lines;
        return true;
    }
    double Lift(const FVector& Player) const
    {
        if (!Treads.Valid() || !Ready()) return 0.;
        // Undo the committed site pose, never the open leaf transform.
        // The fitted hinge axis already includes the building rotation.
        const auto* Batch=Leaf[0].Get();
        const FVector P=Site.InverseTransformPosition(Batch->GetComponentTransform().InverseTransformPosition(Player));
        const FVector Axis=(Pin[1]-Pin[0]).GetSafeNormal2D();
        const double H=Treads.Lift(Axis.X*P.X+Axis.Y*P.Y,Axis.X*P.Y-Axis.Y*P.X,P.Z);
        return Batch->GetComponentTransform().TransformVector(Site.TransformVector(FVector(0.,0.,H))).Z;
    }
    void Hide()
    {
        if (Guide && Client.IsValid()) Client->RemoveViewportWidgetContent(Guide.ToSharedRef());
        Guide.Reset();
        Client.Reset();
        Shown=0;
    }
    void Caption(AActor* Owner,uint32 Flags)
    {
        const bool bInside=(Flags&FSample::Interior)!=0;
        if (!bInside && !(Flags&FSample::Prompt)) { if (Guide) Hide(); return; }
        if (Flags==Shown && Client.IsValid()) return;
        Hide();
        auto* Viewport=Owner->GetWorld()->GetGameViewport();
        if (!Viewport) return;
        const bool bOpen=(Flags&FSample::Opening)!=0;
        const bool bButton=(Flags&FSample::Button)!=0;
        const bool bRead=(Flags&FSample::Reading)!=0;
        const TCHAR* Action=bInside ? (bRead ? TEXT("hide") : TEXT("read")) :
                             bButton ? (bOpen ? TEXT("close") : TEXT("open")) : nullptr;
        const TCHAR* Note=bInside ? (bRead ? TEXT("story") : nullptr) :
                           bOpen ? TEXT("pass") : bButton ? TEXT("approach") : TEXT("climb");
        FString Line=Text->GetStringField(TEXT("title"));
        if (Action) Line+=TEXT("      [ ")+Text->GetStringField(Action)+TEXT(" ]");
        if (Note) Line+=TEXT("\n")+Text->GetStringField(Note);
        Guide=SNew(SBox)
            .Visibility(EVisibility::HitTestInvisible)
            .HAlign(HAlign_Center).VAlign(VAlign_Bottom)
            .Padding(FMargin(16.f,0.f,16.f,38.f))
            [
                SNew(SBorder)
                .BorderImage(FCoreStyle::Get().GetBrush(TEXT("WhiteBrush")))
                .BorderBackgroundColor(FLinearColor(.012f,.028f,.025f,.91f))
                .Padding(FMargin(19.f,11.f))
                [
                    SNew(STextBlock)
                    .Text(FText::FromString(Line))
                    .Font(FCoreStyle::GetDefaultFontStyle(TEXT("Regular"),16))
                    .ColorAndOpacity(FLinearColor(1.f,.91f,.73f))
                    .Justification(ETextJustify::Center)
                    .AutoWrapText(true).WrapTextAt(570.f)
                    .LineHeightPercentage(1.24f)
                ]
            ];
        Client=Viewport;
        Client->AddViewportWidgetContent(Guide.ToSharedRef(),12);
        Shown=Flags;
    }
    void Draw(AActor* Owner,const FSample& Sample)
    {
        if (!Ready()) { Clear(); return; }
        if (Sample.Along!=Previous.Along || Sample.Across!=Previous.Across)
        {
            const FVector Stretch(Sample.Span(),Sample.Span(),1.);
            for (int32 I=0;I<2;++I)
            {
                const FQuat Q(FVector::UpVector,Sample.Angle(I));
                const FTransform Swing(Q,Pin[I]-Q.RotateVector(Pin[I]*Stretch),Stretch);
                Leaf[I]->UpdateInstanceTransform(0,Swing*Site,false,true,true);
            }
        }
        if (Sample.Intensity>0.f)
        {
            auto* Light=Pool.Get();
            if (!Light)
            {
                Light=NewObject<UPointLightComponent>(Owner);
                Owner->AddInstanceComponent(Light);
                Light->SetMobility(EComponentMobility::Movable);
                // Attach to the batch, never to the moving instance.
                Light->SetupAttachment(Leaf[0].Get());
                Light->SetRelativeLocation(Site.TransformPosition(Lamp));
                Light->SetIntensityUnits(ELightUnits::Candelas);
                Light->SetLightColor(FLinearColor::FromSRGBColor(FColor(255,235,202)));
                Light->SetSourceRadius(16.f);
                Light->SetAttenuationRadius(Reach);
                Light->SetCastShadows(false);
                Light->SetVolumetricScatteringIntensity(0.f);
                Light->SetIndirectLightingIntensity(0.f);
                Light->SetIntensity(Sample.Intensity);
                Light->RegisterComponent();
                Pool=Light;
            }
            else if (Sample.Intensity!=Previous.Intensity) Light->SetIntensity(Sample.Intensity);
            if (!Light->IsVisible()) Light->SetVisibility(true);
        }
        else if (Pool.IsValid() && Pool->IsVisible()) Pool->SetVisibility(false);
        Caption(Owner,Sample.Flags);
        Previous=Sample;
    }
    void Clear()
    {
        Hide();
        if (Pool.IsValid()) Pool->DestroyComponent();
        Pool.Reset();
    }
};
