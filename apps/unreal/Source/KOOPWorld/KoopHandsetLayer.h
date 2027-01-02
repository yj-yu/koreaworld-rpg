#pragma once

#include "KoopHandsets.h"
#include "KoopWalks.h"
#include "KoopDress.h"
#include "Dom/JsonObject.h"
#include "HAL/IConsoleManager.h"

namespace KoopHandsets
{
static TAutoConsoleVariable<int32> Enabled(TEXT("r.KOOP.CrowdPhones"),1,
    TEXT("Attach the original phone to a nearby screen or call gesture."));

struct FLayer
{
    struct FHands
    {
        Basis Left,Right;
        const KoopCrowd::Rig* Checked=nullptr;
        bool bFits=false;
    };
    TMap<FString,FHands> Hands;
    TArray<FTransform> Instances;

    void Bind(const TSharedPtr<FJsonObject>& Group)
    {
        Hands.Empty();
        Instances.Empty();
        const TSharedPtr<FJsonObject>* Records=nullptr;
        if (!Group || !Group->TryGetObjectField(TEXT("grips"),Records) || !Records || !*Records ||
            (*Records)->Values.Num()>32) return;
        for (const auto& Pair:(*Records)->Values)
        {
            const TArray<TSharedPtr<FJsonValue>>* V=nullptr;
            if (!Pair.Value || !Pair.Value->TryGetArray(V) || !V || V->Num()!=24) continue;
            float P[24];
            bool Read=true;
            for (int32 I=0;I<24;++I)
            {
                double X=0.;
                if (!(*V)[I] || !(*V)[I]->TryGetNumber(X) || !(std::abs(X)<=500.)) { Read=false; break; }
                P[I]=float(X);
            }
            if (!Read) continue;
            FHands H;
            std::memcpy(&H.Left,P,sizeof(Basis));
            std::memcpy(&H.Right,P+12,sizeof(Basis));
            if (Valid(H.Left) && Valid(H.Right)) Hands.Add(FString(Pair.Key.Len(),*Pair.Key),H);
        }
    }

    // A rigid item cannot shear as two consecutive wrist samples blend.
    // Keep the interpolated centre and remove only shear from the axes.
    void Place(const Basis& B,const FTransform& Root)
    {
        if (!Valid(B)) return;
        const FVector X=KoopFitting::Vec(B.X),Y=KoopFitting::Vec(B.Y);
        const FVector Forward=X.GetSafeNormal(),Up=FVector::CrossProduct(Forward,Y).GetSafeNormal();
        const FVector Right=FVector::CrossProduct(Up,Forward);
        const FMatrix M(FPlane(Forward,0.),FPlane(Right,0.),FPlane(Up,0.),FPlane(0.,0.,0.,1.));
        const double Size=(X.Size()+Y.Size()+KoopFitting::Vec(B.Z).Size())/3.;
        const FTransform Local(FQuat(M),KoopFitting::Vec(B.Origin),FVector(Size));
        Instances.Add(Local*Root);
    }

    const Basis* Grip(U32 Joint,const KoopCrowd::Rig& R)
    {
        auto* H=Hands.Find(UTF8_TO_TCHAR(R.Name));
        if (!H) return nullptr;
        if (H->Checked!=&R)
        {
            H->Checked=&R;
            H->bFits=Matches(H->Left,9,R) && Matches(H->Right,13,R);
        }
        if (!H->bFits) return nullptr;
        return Joint==9 ? &H->Left : &H->Right;
    }

    void Fitted(const KoopFitting::FDisplay& Display,const KoopCrowd::Closeup& Fit,
        const KoopLayers::Walk& W,U32 Revision)
    {
        Basis B{};
        if (Display.Worn && Display.Body.IsValid() && Display.Worn->View.Revision()==Revision &&
            Display.Worn->Handset.Sample(Fit,W,B))
            Place(B,Display.Body->GetComponentTransform());
    }

    void Append(TMap<FString,TArray<FTransform>>& Poses) const
    {
        if (!Instances.IsEmpty()) Poses.Add(TEXT("handheld/phone"),Instances);
    }
};
}
