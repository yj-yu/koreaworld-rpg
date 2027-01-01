#pragma once
#include "KoopStars.h"
#include "KoopSkySheet.h"
#include "KoopSkyFile.h"
#include "Math/RotationMatrix.h"

namespace KoopStars
{
class Layer : public FKoopSkySheet
{
    TArray<Point> Fixed;
    View Previous;
    FKoopSkyFile File;
    U32 Session=0,Loaded=0;
    int32 Height=1080;
    bool bHasPoints=false;

    bool Read(const FString& Folder,U32 Active,const View& Sky,double Now)
    {
        if (Active==Session && Loaded==Sky.Revision && U32(Fixed.Num())==Sky.Count) return true;
        return File.Resolve(Folder,TEXT("Stars.bsc"),Sky.TableSize(),Now,[&](const TArray<uint8>& Data)
        {
            if (!Sky.Matches(Data.GetData(),Data.Num(),Active)) return false;
            Fixed.SetNumUninitialized(Sky.Count);
            FMemory::Memcpy(Fixed.GetData(),Data.GetData()+16,Sky.Count*sizeof(Point));
            Loaded=Sky.Revision;
            Session=Active;
            Previous=View{};
            return true;
        });
    }

    void Build(const View& Sky)
    {
        FProcMeshSection Sheet;
        const double Range=100.*Sky.Radius;
        const auto Add=[&](const Point& Body)
        {
            Light Lamp;
            if (!Sky.Project(Body,Lamp)) return;
            const FVector D(Lamp.North,Lamp.East,Lamp.Up);
            const auto C=FLinearColor(Body.Red,Body.Green,Body.Blue).ToFColor(false);
            const uint32 Start=Sheet.ProcVertexBuffer.Num();
            // Split the rate to preserve phase through a half-precision UV.
            const double High=FMath::RoundToDouble(Lamp.Frequency*64.)/64.;
            const auto Right=FVector::CrossProduct(D,FMath::Abs(D.Z)>.95 ? FVector::ForwardVector : FVector::UpVector).GetSafeNormal();
            for (int32 J=0;J<4;++J)
            {
                auto& V=Sheet.ProcVertexBuffer.AddDefaulted_GetRef();
                V.Position=D*Range;
                V.Normal=D;
                V.Tangent=FProcMeshTangent(Right,false);
                V.Color=C;
                V.UV0=FVector2D((J&1) ? 1. : -1.,J>=2 ? 1. : -1.);
                V.UV1=FVector2D(Lamp.Diameter,Lamp.Strength);
                V.UV2=FVector2D(Lamp.Phase,Lamp.Variation);
                V.UV3=FVector2D(High,Lamp.Frequency-High);
            }
            for (uint32 I : {0u,1u,2u,2u,1u,3u}) Sheet.ProcIndexBuffer.Add(Start+I);
        };
        for (const auto& Star : Fixed) Add(Star);
        for (const auto& Planet : Sky.Planets) Add(Planet);
        // A single section centred on the eye. Motion in the material
        // expands the four corners, including during a camera roll.
        bHasPoints=!Sheet.ProcVertexBuffer.IsEmpty();
        if (bHasPoints)
        {
            Sheet.SectionLocalBox=FBox(FVector(-Range*1.1),FVector(Range*1.1));
            Mesh->SetProcMeshSection(0,Sheet);
        }
        Previous=Sky;
    }

public:
    void Focus(int32 Pixels) {if (Pixels>0) Height=Pixels;}

    void Apply(const FString& Folder,const KoopLive::Frame& F,const View& Sky,bool Outside,double Now)
    {
        if (!Ready() || !Outside || !Sky.Revision || !Read(Folder,F.Session,Sky,Now))
        {
            Hide();
            return;
        }
        if (!Sky.SameLayout(Previous)) Build(Sky);
        if (!bHasPoints)
        {
            Hide();
            return;
        }
        const auto& V=F.View;
        const auto Vector=[](const KoopLive::Position& P){return FVector(P.X,P.Y,P.Z);};
        const auto Basis=FRotationMatrix::MakeFromXZ(Vector(V.Ahead),Vector(V.Up));
        const double Scale=100.*Sky.Radius*FMath::Tan(FMath::DegreesToRadians(.5*V.VerticalFov))/
            FMath::Clamp(Height,360,1080);
        const auto Axis=[&](EAxis::Type Which)
        {
            const auto A=Basis.GetUnitAxis(Which)*Scale;
            return FLinearColor(float(A.X),float(A.Y),float(A.Z));
        };
        Dye->SetVectorParameterValue(TEXT("StarRight"),Axis(EAxis::Y));
        Dye->SetVectorParameterValue(TEXT("StarUp"),Axis(EAxis::Z));
        Dye->SetVectorParameterValue(TEXT("StarTime"),FLinearColor(Sky.Seconds,Sky.Clear,0));
        Mesh->SetWorldLocation(Vector(V.Eye));
        if (!Mesh->IsVisible()) Mesh->SetVisibility(true);
    }
};
}
