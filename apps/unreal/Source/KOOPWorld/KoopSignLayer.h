#pragma once
#include "KoopSigns.h"
#include "KoopMeshLifetime.h"
#include "KoopSurfaces.h"
#include "Async/Async.h"
#include "Engine/Texture2D.h"
#include "HAL/FileManager.h"
#include "Materials/MaterialInstanceDynamic.h"
#include "Math/Float16.h"
#include "Misc/Compression.h"
#include "Misc/Crc.h"
#include "Misc/FileHelper.h"
#include "ProceduralMeshComponent.h"
#include "TextureResource.h"

namespace KoopSigns
{
// KSG geometry is millimetre-accurate, in the same N,E,U frame as KWR.
// Index the compact quads on the worker. Expand only nearby groups to the
// much wider engine vertex format, never a whole dense tile at once.
constexpr int32 CellCm=6400, MipCount=5;
struct FPlacement
{
    Board Sign;
    uint32 Start;
    uint8 Phase;
};
struct FGroup
{
    FIntPoint Cell;
    TArray<FPlacement> Items;
    int32 Faces=0;
};
struct FSheet
{
    Header Info;
    TArray<uint8> Raw;
    TArray<uint8> Mips[MipCount-1];
    TArray<FGroup> Groups;
    const uint8* Pixels() const { return Raw.GetData()+Raw.Num()-Width*Info.Height; }
};
using FReady=TSharedPtr<FSheet,ESPMode::ThreadSafe>;

inline FReady Decode(const FString& File,FIntPoint Key)
{
    const auto Size=IFileManager::Get().FileSize(*File);
    if (Size<=HeaderBytes || Size>Limit) return nullptr;
    TArray<uint8> Encoded;
    auto Result=MakeShared<FSheet,ESPMode::ThreadSafe>();
    auto& Info=Result->Info;
    if (!FFileHelper::LoadFileToArray(Encoded,*File) || Encoded.Num()!=Size ||
        !Info.Read(Encoded.GetData(),Size,Key.X,Key.Y)) return nullptr;
    auto& Raw=Result->Raw;
    Raw.SetNumUninitialized(Info.Bytes);
    View Verified;
    if (!FCompression::UncompressMemory(NAME_Zlib,Raw.GetData(),Raw.Num(),
            Encoded.GetData()+HeaderBytes,Size-HeaderBytes) ||
        !Verified.Open(Info,Raw.GetData(),Raw.Num(),FCrc::MemCrc32(Raw.GetData(),Raw.Num()))) return nullptr;
    TMap<FIntPoint,int32> Active;
    Verified.Each([&](Board Sign,uint32 Start)
    {
        const FIntPoint Cell(FMath::FloorToInt(Sign.North/(10.*CellCm)),FMath::FloorToInt(Sign.East/(10.*CellCm)));
        int32& Id=Active.FindOrAdd(Cell,INDEX_NONE);
        if (Id==INDEX_NONE || Result->Groups[Id].Faces+int32(Sign.Count)>1536)
        {
            Id=Result->Groups.AddDefaulted();
            Result->Groups[Id].Cell=Cell;
        }
        const double East=Key.X*1000.+Sign.East*.001,South=Key.Y*1000.-Sign.North*.001;
        const double Seed=FMath::Sin(FMath::FloorToDouble(East*.25)*12.9898+
                                     FMath::FloorToDouble(South*.25)*78.233)*43758.5453;
        auto& Group=Result->Groups[Id];
        Group.Items.Add(FPlacement{Sign,Start,uint8((Seed-FMath::FloorToDouble(Seed))*255.)});
        Group.Faces+=int32(Sign.Count);
    });
    const uint8* Input=Result->Pixels();
    int32 W=Width,H=Info.Height;
    for (auto& Level:Result->Mips)
    {
        Level.SetNumUninitialized(W*H/4);
        Downsample(Level.GetData(),Input,W,H);
        W/=2;
        H/=2;
        Input=Level.GetData();
    }
    return Result;
}

inline UTexture2D* Texture(const FSheet& Sheet)
{
    auto* Image=UTexture2D::CreateTransient(Width,Sheet.Info.Height,PF_G8);
    if (!Image || !Image->GetPlatformData()) return nullptr;
    auto& Levels=Image->GetPlatformData()->Mips;
    if (Levels.Num()!=1) return nullptr;
    for (int32 Index=0;Index<MipCount;++Index)
    {
        const int32 W=Width>>Index,H=Sheet.Info.Height>>Index;
        if (Index) Levels.Add(new FTexture2DMipMap(W,H,1));
        auto& Bulk=Levels[Index].BulkData;
        void* Dest=Bulk.Lock(LOCK_READ_WRITE);
        if (Index) Dest=Bulk.Realloc(W*H);
        if (Dest) FMemory::Memcpy(Dest,Index ? Sheet.Mips[Index-1].GetData() : Sheet.Pixels(),W*H);
        Bulk.Unlock();
        if (!Dest) return nullptr;
    }
    Image->SRGB=false;
    Image->NeverStream=true;
    Image->CompressionSettings=TC_Grayscale;
    Image->AddressX=TA_Clamp;
    Image->AddressY=TA_Clamp;
    Image->Filter=TF_Trilinear;
    Image->UpdateResource();
    return Image;
}

inline float InkValue(uint16 Bits)
{
    FFloat16 Value;
    Value.Encoded=Bits;
    return Value.GetFloat();
}
inline void Geometry(FProcMeshSection& Part,const FSheet& Sheet,const FGroup& Group)
{
    Part.bEnableCollision=false;
    Part.bSectionVisible=true;
    Part.ProcVertexBuffer.SetNum(4*Group.Faces);
    Part.ProcIndexBuffer.Reserve(6*Group.Faces);
    uint32 First=0;
    const double Scale=double(Width)/(65535.*Sheet.Info.Height);
    for (const auto& Item:Group.Items)
    {
        const auto& Centre=Item.Sign;
        const uint8* Source=Sheet.Raw.GetData()+Item.Start;
        for (uint32 I=0;I<Centre.Count;++I)
        {
            Quad Q;
            FMemory::Memcpy(&Q,Source+44*I,44);
            const auto& N=Q.Normal;
            const FVector Normal=FVector(N[0],N[1],N[2]).GetSafeNormal();
            const auto& A=Q.Corner[0];
            const auto& B=Q.Corner[1];
            FVector Axis=FVector(B[0]-A[0],B[1]-A[1],B[2]-A[2]);
            Axis=FVector::VectorPlaneProject(Axis,Normal);
            if (!Axis.Normalize())
            {
                FVector Other;
                Normal.FindBestAxisVectors(Axis,Other);
            }
            const FVector2D Film(InkValue(Q.Ink[3]),FMath::Max(0.,Q.Age/127.));
            const FVector2D RedGreen(InkValue(Q.Ink[0]),InkValue(Q.Ink[1]));
            const FVector2D BlueSize(InkValue(Q.Ink[2]),Sheet.Info.Height);
            const FColor Flags(Item.Phase,Q.Letter() ? 255 : 0,0,255);
            for (int32 J=0;J<4;++J)
            {
                FProcMeshVertex& V=Part.ProcVertexBuffer[First+J];
                const auto& P=Q.Corner[J];
                V.Position=FVector(Centre.North+P[0],Centre.East+P[1],Centre.Up+P[2])*.1;
                V.Normal=Normal;
                V.Tangent=FProcMeshTangent(Axis,false);
                V.UV0=FVector2D(Q.Rect[(J==1 || J==2) ? 2 : 0]/65535.,
                                FMath::Min(1.,Q.Rect[J<2 ? 3 : 1]*Scale));
                V.UV1=Film;
                V.UV2=RedGreen;
                V.UV3=BlueSize;
                V.Color=Flags;
                Part.SectionLocalBox+=V.Position;
            }
            for (const uint32 Index:{0u,1u,2u,0u,2u,3u}) Part.ProcIndexBuffer.Add(First+Index);
            First+=4;
        }
    }
}

// A tile keeps only the file name until the player can see the block. The
// moving origin affects world placement, never glyph coordinates or phase.
struct FRegion
{
    FString File;
    TFuture<FReady> Pending;
    FReady Ready;
    TWeakObjectPtr<UMaterialInstanceDynamic> Material;
    TMap<int32,TWeakObjectPtr<UProceduralMeshComponent>> Drawn;
    int32 Visible=0;
    bool bWaiting=false;

    void Move(const FVector& Offset)
    {
        for (const auto& Item:Drawn) if (Item.Value.IsValid()) Item.Value->SetWorldLocation(Offset);
    }
    void Show(bool bVisible)
    {
        for (const auto& Item:Drawn) if (Item.Value.IsValid()) Item.Value->SetVisibility(bVisible);
    }
    void Release()
    {
        for (auto& Item:Drawn) KoopMeshLifetime::Retire(Item.Value);
        Material.Reset();
        Drawn.Reset();
        Ready.Reset();
        Pending=TFuture<FReady>();
        Visible=0;
        bWaiting=false;
    }
    template<class Configure>
    bool Bind(AActor* Owner,Configure SetWeather)
    {
        if (Material.IsValid()) return true;
        const FString Name=TEXT("M_V4_sign1_Both_Mask500000")+KoopSurfaces::Suffix();
        const FString Path=TEXT("/Game/KOOP/Generated/V4/")+Name+TEXT(".")+Name;
        auto* Base=LoadObject<UMaterialInterface>(nullptr,*Path,nullptr,LOAD_NoWarn);
        if (!Base) return false;
        auto* Image=Texture(*Ready);
        if (!Image) return false;
        auto* Mat=UMaterialInstanceDynamic::Create(Base,Owner);
        if (!Mat) return false;
        Mat->SetTextureParameterValue(TEXT("Lettering"),Image);
        SetWeather(Mat);
        Material=Mat;
        return true;
    }
    template<class Configure>
    void Update(AActor* Owner,FIntPoint Key,FVector Offset,FVector Eye,double Radius,int32& Budget,Configure SetWeather)
    {
        if (File.IsEmpty()) return;
        Eye-=Offset;
        const double North=Eye.X-FMath::Clamp(Eye.X,-100000.,0.);
        const double East=Eye.Y-FMath::Clamp(Eye.Y,0.,100000.);
        const double Distance2=North*North+East*East;
        if (Radius<=0 || Distance2>FMath::Square(Radius+18000.))
        {
            if (Ready || Pending.IsValid()) Release();
            return;
        }
        if (!Ready)
        {
            if (!Pending.IsValid())
            {
                if (Distance2>FMath::Square(Radius+10500.)) return;
                Pending=Async(EAsyncExecution::ThreadPool,[Name=File,Key](){ return Decode(Name,Key); });
                bWaiting=true;
                return;
            }
            if (!Pending.IsReady()) return;
            Ready=Pending.Get();
            Pending=TFuture<FReady>();
            if (!Ready)
            {
                UE_LOG(LogTemp,Warning,TEXT("KOOP_SIGNS invalid sheet tile=%d,%d"),Key.X,Key.Y);
                File.Empty();
                bWaiting=false;
                return;
            }
        }
        // Outside regions keep their compressed source geometry until the
        // next transition. A small overlap keeps cell seams off the screen.
        struct FNear { double Distance; int32 Id; };
        TArray<FNear,TInlineAllocator<64>> Wanted;
        for (int32 Id=0;Id<Ready->Groups.Num();++Id)
        {
            const auto& Group=Ready->Groups[Id];
            const auto Cell=Group.Cell;
            const double D=FMath::Square((Cell.X+.5)*CellCm-Eye.X)+FMath::Square((Cell.Y+.5)*CellCm-Eye.Y);
            if (auto* Part=Drawn.Find(Id))
            {
                if (D>FMath::Square(Radius+9200.) || !Part->IsValid())
                {
                    KoopMeshLifetime::Retire(*Part);
                    Drawn.Remove(Id);
                    Visible-=Group.Items.Num();
                }
            }
            else if (D<=FMath::Square(Radius+4900.)) Wanted.Add(FNear{D,Id});
        }
        if (Wanted.Num()>Budget)
            Wanted.Sort([](const FNear& A,const FNear& B){return A.Distance<B.Distance;});
        bWaiting=Wanted.Num()>Budget;
        for (const auto& Job:Wanted)
        {
            if (!Budget) break;
            if (!Bind(Owner,SetWeather))
            {
                UE_LOG(LogTemp,Warning,TEXT("KOOP_SIGNS missing material or texture tile=%d,%d"),Key.X,Key.Y);
                Release();
                File.Empty();
                return;
            }
            --Budget;
            const auto& Group=Ready->Groups[Job.Id];
            FProcMeshSection Part;
            Geometry(Part,*Ready,Group);
            auto* Mesh=NewObject<UProceduralMeshComponent>(Owner);
            Owner->AddInstanceComponent(Mesh);
            Mesh->SetMobility(EComponentMobility::Movable);
            Mesh->SetCanEverAffectNavigation(false);
            Mesh->SetCollisionEnabled(ECollisionEnabled::NoCollision);
            Mesh->SetCastShadow(false);
            Mesh->SetMaterial(0,Material.Get());
            Mesh->SetProcMeshSection(0,Part);
            Mesh->SetWorldLocation(Offset);
            Mesh->RegisterComponent();
            Drawn.Add(Job.Id,Mesh);
            Visible+=Group.Items.Num();
        }
    }
};
}
