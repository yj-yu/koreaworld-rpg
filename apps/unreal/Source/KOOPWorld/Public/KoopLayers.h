#pragma once

#include "KoopFrame.h"
#include "KoopTransport.h"
#include "KoopActivity.h"
#include "KoopScene.h"
#include "KoopStreet.h"
#include "KoopSky.h"
#include "KoopWindFarms.h"
#include "KoopMeadow.h"
#include "KoopVehicleTint.h"

// Local development only. A KXL1 envelope keeps an exact KWF4 as its first
// payload. Each following block is optional, tagged and bounded. No paths,
// commands, pointers, account identifiers or persistent simulation state.
namespace KoopLayers
{
using KoopLive::Byte;
using KoopLive::U32;

// Advertise only features that can be consumed by this renderer. A new
// feature does not require a protocol revision or an unrelated asset pack.
enum Feature : U32 { MotionData=1u, LightSchedules=2u, WeatherData=4u, FaceData=8u, NearbyData=16u,
    TransportData=32u, PaintData=64u, ActivityData=128u, DistrictData=256u, LandmarkData=512u, SceneData=1024u, StreetData=2048u,
    FlightData=4096u,PoseData=8192u,SkyData=16384u,MeadowData=32768u,VehicleTintData=65536u,
    WalkData=131072u,CompactData=262144u,TurbineData=524288u };
inline U32 Supported(bool HasRig,bool HasFaces=false,bool HasWalks=false,bool Compact=false)
{
    return LightSchedules | WeatherData | TransportData | PaintData | ActivityData | DistrictData | LandmarkData | SceneData | StreetData | FlightData | PoseData | SkyData |
        MeadowData | VehicleTintData | TurbineData | (HasRig ? MotionData | (HasWalks ? WalkData : 0u) |
        (HasFaces ? FaceData | NearbyData | (Compact ? CompactData : 0u) : 0u) : 0u);
}
inline constexpr U32 CloseupLimit=4;
struct Fitting
{
    U32 Index,Slot,Revision,Id;
};
static_assert(sizeof(Fitting)==16,"Unexpected closeup packing");
struct Gait
{
    U32 Index;
    float Phase,From;
    U32 Next;
    float Weight;
};
static_assert(sizeof(Gait)==20,"Unexpected gait packing");
inline constexpr U32 WalkClips=24;
struct Walk
{
    U32 Index;
    Byte Clip,Previous;
    std::uint16_t Weight;
};
static_assert(sizeof(Walk)==8,"Unexpected walking clip packing");
inline U32 NextRow(U32 Row)
{
    const U32 Count=Row<16 || Row>=32 ? 16 : 4;
    return Row-Row%Count+(Row+1)%Count;
}
inline bool Split(const char* Name,U32& Length,U32& Row)
{
    // Names validated and NUL terminated by Packet::Open.
    const char* P=std::strrchr(Name,'_');
    if (!P || P==Name || P[1]<'0' || P[1]>'9') return false;
    Length=U32(P-Name);
    Row=U32(P[1]-'0');
    if (P[2])
    {
        if (!Row || P[2]<'0' || P[2]>'9' || P[3]) return false;
        Row=10*Row+U32(P[2]-'0');
    }
    return Row<48;
}

struct Face
{
    U32 Index=0;
    float Yaw=0,Posture=0,Smile=0,Time=0,Width=1;
    U32 Skin=0,Hair=0,Top=0,Legs=0,Flags=0;
    bool Valid() const
    {
        return Yaw>=-1.201f && Yaw<=1.201f && KoopLive::Level(Posture) &&
            Smile>=-1 && Smile<=1 && Time>=0 && Time<=10000 && Width>=.5f && Width<=1.5f &&
            (Skin|Hair|Top|Legs)<=0xffffff && Flags<128 && (Flags&96)!=96;
    }
    bool SameOutfit(const Face& B) const
    {
        return Skin==B.Skin && Hair==B.Hair && Top==B.Top && Legs==B.Legs && Flags==B.Flags;
    }
};
static_assert(sizeof(Face)==44,"Unexpected face packing");

struct Air
{
    float Density,Opacity,Film,Falling,Frost,Flash,Dust,Yellow,North,East;
    bool Valid(const KoopLive::Frame& F) const
    {
        return !F.Inside && (!Density || F.Weather==2 || F.Weather==3) &&
            KoopLive::Level(Density) && KoopLive::Level(Opacity) &&
            KoopLive::Level(Film) && KoopLive::Level(Falling) &&
            KoopLive::Level(Frost) && KoopLive::Level(Flash) &&
            KoopLive::Level(Dust) && (Yellow==0 || Yellow==1) &&
            North>=-256 && North<=256 && East>=-256 && East<=256;
    }
};
static_assert(sizeof(Air)==40,"Unexpected weather packing");

// The rest of the flown suit's state. Units and order as in flightBlock,
// tools/pc/world/layers.mjs. The frame's camera already has its own part.
struct Flight
{
    float Bank,Tilt,Thrust,Height,Hover,Kneel,Wall,Ground,Water;
    float Felt[3],Wind[3],CameraRoll;
    bool Valid() const
    {
        const auto Near=[](float V,float Most){return V>=-Most && V<=Most;};
        for (const float V:{Height,Wall,Ground,Felt[0],Felt[1],Felt[2],Wind[0],Wind[1],Wind[2],CameraRoll})
            if (!Near(V,1e5f)) return false;
        return Near(Bank,1.31f) && Tilt>=-.61f && Tilt<=2.71f && KoopLive::Level(Thrust) &&
            KoopLive::Level(Hover) && KoopLive::Level(Kneel) && (Water==0 || Water==1);
    }
};
static_assert(sizeof(Flight)==64,"Unexpected flight packing");

// The suit as the shared game posed it. See poseBlock in tools/pc/world/layers.mjs.
struct Pose
{
    KoopLive::Position Offset; // Body origin from the player's position, cm.
    float Body[4],Limbs[4][4]; // x y z w. Limbs are turned from the baked rest pose.
    bool Valid() const
    {
        const auto Unit=[](const float* Q)
        {
            const float N=Q[0]*Q[0]+Q[1]*Q[1]+Q[2]*Q[2]+Q[3]*Q[3];
            return N>.995f && N<1.005f;
        };
        for (const float V:{Offset.X,Offset.Y,Offset.Z}) if (!(V>=-500.f && V<=500.f)) return false;
        for (const auto& Q:Limbs) if (!Unit(Q)) return false;
        return Unit(Body);
    }
    // Arms hang from the shoulders and legs from the hips, west one first.
    const float* Limb(bool Leg,double East) const { return Limbs[(Leg?2:0)+(East>0?1:0)]; }
};
static_assert(sizeof(Pose)==92,"Unexpected pose packing");

struct Frame
{
    KoopLive::Packet Base;
    KoopTransport::Batch Transport;
    KoopActivity::Batch Activities;
    KoopScene::Scene Secondary,Labels;
    KoopStreet::Batch Fixtures;
    // Default matches the original constant evening estimate on KWF4.
    float Districts[4]={.0855f,.345f,.24495f,.2461f};
    float Rates[4]={.36f,0.f,.36f,.36f};
    U32 LandmarkPhase=3u; // Day, sunset, night, or legacy without a schedule.
    Air Atmosphere{};
    bool HasAir=false;
    KoopSky::View Stars;
    KoopWindFarms::Weather Turbines;
    KoopMeadow::Header Meadow{};
    KoopVehicleTint::Batch VehicleTint;
    Flight Suit{};
    bool HasSuit=false;
    Pose Posed{};
    bool HasPose=false;
    const Byte* Motion=nullptr;
    U32 Count=0;
    const Byte* Walks=nullptr;
    U32 WalkCount=0;
    const Byte* Faces=nullptr;
    U32 FaceCount=0;
    Fitting Closeups[CloseupLimit]{};
    U32 Fitted=0;

    const Fitting* Closeup(U32 Index) const
    {
        for (U32 I=0;I<Fitted;++I)
            if (Closeups[I].Index==Index) return &Closeups[I];
        return nullptr;
    }

    Gait At(U32 I) const
    {
        Gait G{};
        if (Motion && I<Count) std::memcpy(&G,Motion+std::size_t(I)*sizeof(G),sizeof(G));
        return G;
    }
    Walk AtWalk(U32 I) const
    {
        Walk W{};
        if (Walks && I<WalkCount) std::memcpy(&W,Walks+std::size_t(I)*sizeof(W),sizeof(W));
        return W;
    }
    Face AtFace(U32 I) const
    {
        Face F{};
        if (Faces && I<FaceCount) std::memcpy(&F,Faces+std::size_t(I)*sizeof(F),sizeof(F));
        return F;
    }
    bool Open(const Byte* Data,std::size_t Size)
    {
        *this=Frame{};
        if (!Data || Size>8u*1024*1024 || Size<16) return false;
        if (!std::memcmp(Data,"KWF4",4)) return Base.Open(Data,Size);
        if (std::memcmp(Data,"KXL1",4)) return false;
        U32 Words[4];
        std::memcpy(Words,Data,sizeof(Words));
        const U32 Length=Words[1],N=Words[2];
        Frame Result;
        constexpr U32 MaxLayers=17;
        if (Length>Size-16 || !N || N>MaxLayers || Words[3] || !Result.Base.Open(Data+16,Length)) return false;
        std::size_t Cursor=16+Length;
        U32 Seen[MaxLayers]{};
        const Byte* PaintBytes=nullptr;
        U32 PaintLength=0;
        for (U32 K=0;K<N;++K)
        {
            if (Size-Cursor<8) return false;
            const auto* Tag=Data+Cursor;
            for (int J=0;J<4;++J)
                if (!(Tag[J]>='A' && Tag[J]<='Z') && !(J && Tag[J]>='0' && Tag[J]<='9')) return false;
            U32 Bytes;
            std::memcpy(&Seen[K],Tag,4);
            std::memcpy(&Bytes,Tag+4,4);
            for (U32 J=0;J<K;++J) if (Seen[J]==Seen[K]) return false;
            Cursor+=8;
            if (!Bytes || Bytes>524288 || Bytes>Size-Cursor) return false;
            if (!std::memcmp(Tag,"WIN1",4))
            {
                if (Bytes!=sizeof(Result.Rates))
                {
                    constexpr U32 Prefix=sizeof(Result.Rates)+sizeof(Result.Districts);
                    if (Bytes==Prefix+sizeof(Result.LandmarkPhase))
                    {
                        std::memcpy(&Result.LandmarkPhase,Data+Cursor+Prefix,sizeof(Result.LandmarkPhase));
                        if (Result.LandmarkPhase>2u) return false;
                    }
                    else if (Bytes!=Prefix) return false;
                    std::memcpy(Result.Districts,Data+Cursor+sizeof(Result.Rates),sizeof(Result.Districts));
                    for (const float V:Result.Districts) if (!KoopLive::Level(V)) return false;
                }
                // WIN1 may include a second vector. The prefix always
                // ends after four rates, independent of the layer order.
                std::memcpy(Result.Rates,Data+Cursor,sizeof(Result.Rates));
                for (const float Rate:Result.Rates) if (!KoopLive::Level(Rate)) return false;
            }
            else if (!std::memcmp(Tag,"SKY1",4))
            {
                if (Result.Base.State.Inside || !Result.Stars.Open(Data+Cursor,Bytes)) return false;
            }
            else if (!std::memcmp(Tag,"WND1",4))
            {
                if (Result.Base.State.Inside || !Result.Turbines.Open(Data+Cursor,Bytes)) return false;
            }
            else if (!std::memcmp(Tag,"MEA1",4))
            {
                const auto& F=Result.Base.State;
                if (F.Inside || !Result.Meadow.Open(Data+Cursor,Bytes)) return false;
                const double X=double(F.East)*1000.+F.View.Eye.Y*.01-Result.Meadow.CX;
                const double Z=double(F.South)*1000.-F.View.Eye.X*.01-Result.Meadow.CZ;
                if (!(X*X+Z*Z<1.)) return false;
            }
            else if (!std::memcmp(Tag,"VTC1",4))
            {
                if (!Result.VehicleTint.Open(Data+Cursor,Bytes,Result.Base)) return false;
            }
            else if (!std::memcmp(Tag,"ATM1",4))
            {
                if (Bytes!=sizeof(Air)) return false;
                std::memcpy(&Result.Atmosphere,Data+Cursor,Bytes);
                if (!Result.Atmosphere.Valid(Result.Base.State)) return false;
                Result.HasAir=true;
            }
            else if (!std::memcmp(Tag,"FLT1",4))
            {
                if (Bytes!=sizeof(Flight) || Result.Base.State.Mode!=3) return false;
                std::memcpy(&Result.Suit,Data+Cursor,Bytes);
                if (!Result.Suit.Valid()) return false;
                Result.HasSuit=true;
            }
            else if (!std::memcmp(Tag,"PSE1",4))
            {
                if (Bytes!=sizeof(Pose) || Result.Base.State.Mode!=3) return false;
                std::memcpy(&Result.Posed,Data+Cursor,Bytes);
                if (!Result.Posed.Valid()) return false;
                Result.HasPose=true;
            }
            else if (!std::memcmp(Tag,"SGN1",4))
            {
                auto& Signs=Result.Labels;
                if (!Signs.Open(Data+Cursor,Bytes) || Signs.Count>48 || Signs.Options!=KoopScene::Exterior ||
                    Signs.Ambient!=0 || Signs.Key!=0) return false;
                for (U32 I=0;I<Signs.Count;++I) if (Signs.At(I).Style!=KoopScene::Plate) return false;
            }
            else if (!std::memcmp(Tag,"STR1",4))
            {
                if (Result.Base.State.Inside || !Result.Fixtures.Open(Data+Cursor,Bytes)) return false;
            }
            else if (!std::memcmp(Tag,"SCN1",4))
            {
                if (Result.Base.State.Mode!=1 || Result.Base.State.Inside ||
                    !Result.Secondary.Open(Data+Cursor,Bytes)) return false;
            }
            else if (!std::memcmp(Tag,"ACT1",4))
            {
                if (Result.Base.State.Inside || !Result.Activities.Open(Data+Cursor,Bytes)) return false;
            }
            else if (!std::memcmp(Tag,"MOV1",4))
            {
                if (Result.Base.State.Inside || !Result.Transport.Open(Data+Cursor,Bytes)) return false;
            }
            else if (!std::memcmp(Tag,"MPT1",4))
            {
                PaintBytes=Data+Cursor;
                PaintLength=Bytes;
            }
            else if (!std::memcmp(Tag,"NAR1",4))
            {
                if (Bytes%sizeof(Fitting) || Bytes>sizeof(Result.Closeups)) return false;
                Result.Fitted=Bytes/sizeof(Fitting);
                std::memcpy(Result.Closeups,Data+Cursor,Bytes);
            }
            else if (!std::memcmp(Tag,"FAC1",4))
            {
                if (Bytes%sizeof(Face)) return false;
                Result.Faces=Data+Cursor;
                Result.FaceCount=Bytes/sizeof(Face);
            }
            else if (!std::memcmp(Tag,"WLK1",4))
            {
                if (Result.Base.State.Inside || Bytes%sizeof(Walk)) return false;
                Result.Walks=Data+Cursor;
                Result.WalkCount=Bytes/sizeof(Walk);
            }
            else if (!std::memcmp(Tag,"GAI1",4))
            {
                if (Bytes%sizeof(Gait)) return false;
                Result.Motion=Data+Cursor;
                Result.Count=Bytes/sizeof(Gait);
                if (Result.Count>Result.Base.State.Count) return false;
                U32 Last=0;
                for (U32 I=0;I<Result.Count;++I)
                {
                    const auto G=Result.At(I);
                    if (G.Index>=Result.Base.State.Count || (I && G.Index<=Last) ||
                        !KoopLive::Level(G.Phase) || !(G.From>=0 && G.From<48) ||
                        G.Next>=48 || !KoopLive::Level(G.Weight) ||
                        (G.Weight ? G.Next!=NextRow(U32(G.From)) : G.Next || G.From)) return false;
                    const auto A=Result.Base.At(G.Index);
                    U32 L,R;
                    if (A.Type!=1 || !Split(A.Model,L,R)) return false;
                    Last=G.Index;
                }
            }
            Cursor+=Bytes;
        }
        if (Cursor!=Size) return false;
        if (Result.Secondary.Items && (Result.Transport.Count || Result.Activities.Count || Result.Fixtures.Count)) return false;
        if (Result.Labels.Items && !Result.Fixtures.Count) return false;
        if (PaintBytes && !Result.Transport.Bind(PaintBytes,PaintLength)) return false;
        if (N>16 && !Result.Turbines.Valid()) return false;
        // Independent of block order. WLK1 may name only a walking GAI1
        // actor. A phone call must never replace a seated or running row.
        if (Result.WalkCount>Result.Count) return false;
        for (U32 I=0,J=0;I<Result.WalkCount;++I)
        {
            const Walk W=Result.AtWalk(I);
            if (!W.Clip || W.Clip>WalkClips || W.Previous>WalkClips ||
                W.Clip==W.Previous || bool(W.Previous)!=bool(W.Weight)) return false;
            while (J<Result.Count && Result.At(J).Index<W.Index) ++J;
            if (J>=Result.Count || Result.At(J++).Index!=W.Index) return false;
            U32 L,R;
            if (!Split(Result.Base.At(W.Index).Model,L,R) || R>=16) return false;
        }
        // Blocks may arrive in either order. Never pair a face by array
        // position without checking the original actor index as well.
        if (Result.Faces)
        {
            if (Result.FaceCount!=Result.Count) return false;
            for (U32 I=0;I<Result.Count;++I)
            {
                const auto F=Result.AtFace(I);
                if (!F.Valid() || F.Index!=Result.At(I).Index) return false;
            }
        }
        if (Result.Fitted)
        {
            if (!Result.FaceCount || Result.Base.State.Inside || Result.Base.State.Mode!=1) return false;
            U32 Mask=0,J=0;
            for (U32 I=0;I<Result.Fitted;++I)
            {
                const Fitting& C=Result.Closeups[I];
                if (!C.Revision || C.Slot>=CloseupLimit || (Mask&(1u<<C.Slot)) ||
                    (I && Result.Closeups[I-1].Index>=C.Index)) return false;
                Mask|=1u<<C.Slot;
                while (J<Result.Count && Result.At(J).Index<C.Index) ++J;
                if (J>=Result.Count || Result.At(J).Index!=C.Index ||
                    Result.Base.At(C.Index).Id!=C.Id) return false;
                for (U32 K=0;K<I;++K) if (Result.Closeups[K].Id==C.Id) return false;
            }
        }
        *this=Result;
        return true;
    }
};
}
