#pragma once

#include "KoopFrame.h"
#include "KoopTransport.h"
#include "KoopActivity.h"
#include "KoopScene.h"
#include "KoopMatch.h"
#include "KoopRoster.h"
#include "KoopTowerLight.h"
#include "KoopRainbow.h"
#include "KoopMoon.h"
#include "KoopStars.h"
#include "KoopVisibility.h"
#include "KoopStreet.h"
#include "KoopOnsong.h"
#include "KoopSiteSeason.h"
#include "KoopGestures.h"
#include "KoopYard.h"
#include "KoopShops.h"
#include "KoopWindbreaks.h"
#include <cmath>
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
    FlightData=4096u,PoseData=8192u,GestureData=16384u,HandsetData=32768u,StanceData=65536u,FlyerData=131072u,SkewerData=262144u,
    UmbrellaData=524288u,CupData=1048576u,BagData=2097152u,ScreenData=4194304u,
    // Keep the shared low flags and the legacy spectator bit unchanged.
    WindbreakData=1u<<24,SkylineData=1u<<25,ShopData=1u<<26,PavementData=1u<<27,HallData=1u<<28,ViewerData=1u<<29,
    YardData=1u<<30,RiverData=1u<<31 };
constexpr U32 CycleCamera=8u;
inline U32 Supported(bool HasRig,bool HasFaces=false,bool HasHandset=false,bool HasFlyer=false,bool HasSkewer=false,bool HasUmbrella=false,bool HasCups=false,bool HasBags=false)
{
    return LightSchedules | WeatherData | PavementData | TransportData | PaintData | ActivityData | DistrictData | LandmarkData |
        SceneData | HallData | ViewerData | YardData | RiverData | StreetData | ShopData | SkylineData | WindbreakData | FlightData | PoseData |
        (HasRig ? MotionData | (HasFaces ? FaceData | NearbyData | GestureData | StanceData |
            (HasHandset ? HandsetData | ScreenData : 0u) | (HasFlyer ? FlyerData : 0u) | (HasSkewer ? SkewerData : 0u) |
            (HasUmbrella ? UmbrellaData : 0u) | (HasCups ? CupData : 0u) | (HasBags ? BagData : 0u) : 0u) : 0u);
}
// The first word (KXA1) is full. Local visual flags retain their
// existing values for offline surveys. In KXB1 these occupy bits 16..21.
enum Extension : U32 { SkyData=16384u,MeadowData=32768u,VehicleTintData=65536u,
    WalkData=131072u,CompactData=262144u,TurbineData=524288u };
constexpr U32 ExtensionShift=2;
inline U32 SupportedExt(bool HasRig,bool HasFaces=false,bool HasWalks=false,bool Compact=false)
{
    return SkyData | MeadowData | VehicleTintData | TurbineData |
        (HasRig && HasWalks ? WalkData : 0u) | (HasRig && HasFaces && Compact ? CompactData : 0u);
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

// ATM2 appends one complete snapshot of the game's 8 by 8 road samples.
// Origin follows the same tile and centimetre basis as Player. Cells
// remain in browser row order (east, then south). No client-side thaw.
struct Pavement
{
    KoopLive::Position Origin{};
    std::uint16_t Cells[64]{};

    bool Valid(const KoopLive::Frame& F) const
    {
        if (F.Inside || !KoopLive::Valid(Origin) || std::abs(Origin.X-F.Player.X)>3200.f ||
            std::abs(Origin.Y-F.Player.Y)>3200.f || std::abs(Origin.Z-F.Player.Z)>800.f) return false;
        for (const auto V:Cells) if (V>2047u) return false;
        return true;
    }

    // Five-bit snow and water as multiples of eight. One bilinear RGBA8
    // lookup and a factor of 255/248 recover the source weights.
    void Pixels(Byte* Out) const
    {
        for (const auto V:Cells)
        {
            *Out++=Byte((V&31u)*8u);
            *Out++=Byte(((V>>5)&31u)*8u);
            *Out++=V&1024u ? 255 : 0;
            *Out++=255;
        }
    }
};
static_assert(sizeof(Pavement)==140,"Unexpected pavement packing");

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

// One state for the entire river, independent of the number of tiles.
// Jets is the game's decision, including the date and weather vetoes.
struct River
{
    float Wave=1.f, Rain=0.f, Cloud=0.f, Shade=0.f;
    U32 Jets=0;
    bool Valid() const
    {
        return Wave>=0.f && Wave<=4.f && KoopLive::Level(Rain) && KoopLive::Level(Cloud) &&
            Cloud>=Rain && KoopLive::Level(Shade) && Jets<=1u;
    }
};
static_assert(sizeof(River)==20);

// The upper bits give the last valid slot. Zero is an absent plan, e.g.
// an earlier client or a package without the corresponding display tiles.
struct PoolState
{
    U32 Revision=0, Filled=0;
    bool Valid() const
    {
        return (Revision&0x7ffffffu) && Filled<=(0xffffffffu>>(31u-(Revision>>27)));
    }
    bool Wet(U32 Plan,U32 Index) const
    {
        return Plan && Revision==Plan && Index<32u && (Filled&(1u<<Index));
    }
};
static_assert(sizeof(PoolState)==8);

// Index zero is the foyer. The remaining sections are the sibling halls
// as ordered by the browser. Only a new floor or tile needs another KWR1.
struct RoomSections
{
    U32 Count=1, Visible=1;
    bool Valid() const
    {
        return Count>=2 && Count<=32 && (Visible&1u) && (Count==32 || !(Visible>>Count));
    }
    bool Shows(U32 I) const { return I<Count && I<32 && (Visible&(1u<<I)); }
};
static_assert(sizeof(RoomSections)==8);

// The direct player's web hall owns movement, the camera and the door
// curve. This sample only poses the two resident leaves and the warm pool.
// No scene replacement. The garden must stay visible from the doorway.
struct Passage
{
    enum : U32 { Eye=1u, Prompt=2u, Interior=4u, Reading=8u, Button=16u, Opening=32u };
    U32 Flags=0;
    float Along=1.f,Across=0.f,Intensity=0.f;
    bool Valid() const
    {
        const float Radius2=Along*Along+Across*Across;
        return !(Flags&~63u) && Along>=0 && Across>=0 && Radius2>=.85f*.85f && Radius2<=1.15f*1.15f &&
            Intensity>=0 && Intensity<=80 &&
            (!(Flags&Interior) || ((Flags&Eye) && !(Flags&Prompt))) &&
            (!(Flags&Reading) || (Flags&Interior)) && (!(Flags&Button) || (Flags&Prompt));
    }
    // Unreal coordinates are -Z,X,Y in the original frame. The fitted
    // site's depth and width can differ, so use the actual projected span.
    float Angle(int Side) const { return (Side ? -1.f : 1.f)*std::atan2(Across,Along); }
    float Span() const { return std::sqrt(Along*Along+Across*Across); }
};
static_assert(sizeof(Passage)==16);

struct Frame
{
    KoopLive::Packet Base;
    RoomSections Interior;
    U32 Serving=0; // Optional furniture-independent tray revision for a shop.
    KoopTransport::Batch Transport;
    KoopActivity::Batch Activities;
    KoopScene::Scene Secondary,Labels;
    KoopMatch::View Match;
    KoopRoster::View Roster;
    KoopRoster::CloseView FineRoster;
    KoopScene::Hall Tour{};
    U32 Viewer=0;
    Passage Entry;
    bool HasPassage=false;
    KoopYard::Sample Yard;
    KoopStreet::Batch Fixtures;
    KoopOnsong::Batch Onsong;
    KoopSiteSeason::State Sites;
    KoopShops::Batch Shops;
    KoopWindbreaks::Batch Windbreaks;
    // Default matches the original constant evening estimate on KWF4.
    float Districts[4]={.0855f,.345f,.24495f,.2461f};
    float Rates[4]={.36f,0.f,.36f,.36f};
    U32 LandmarkPhase=3u; // Day, sunset, night, or legacy without a schedule.
    KoopTowerLight::Tint Tower{};
    bool HasTower=false;
    float Skyline=-1.f; // Absent on older links. Zero is an explicit lights-out.
    KoopRainbow::Pair Rainbow{};
    KoopMoon::Disc Moon{};
    KoopStars::View Stars{};
    Air Atmosphere{};
    KoopVisibility::Sight Horizon{};
    bool HasAir=false;
    River Han{};
    PoolState Pools{};
    bool HasRiver=false;
    Pavement Ground{};
    bool HasGround=false;
    KoopSky::View NightSky{};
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
    KoopSocial::Batch Gestures;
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
        constexpr U32 MaxLayers=32;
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
                    constexpr U32 PhaseEnd=Prefix+sizeof(Result.LandmarkPhase);
                    if (Bytes==PhaseEnd || Bytes==PhaseEnd+sizeof(Result.Skyline))
                    {
                        std::memcpy(&Result.LandmarkPhase,Data+Cursor+Prefix,sizeof(Result.LandmarkPhase));
                        if (Result.LandmarkPhase>2u) return false;
                        if (Bytes>PhaseEnd)
                        {
                            std::memcpy(&Result.Skyline,Data+Cursor+PhaseEnd,sizeof(Result.Skyline));
                            if (!KoopLive::Level(Result.Skyline)) return false;
                        }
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
                if (Result.Base.State.Inside || !Result.NightSky.Open(Data+Cursor,Bytes)) return false;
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
            else if (!std::memcmp(Tag,"NSL1",4))
            {
                static_assert(sizeof(Result.Tower)==12,"Tower light layout");
                if (Result.Base.State.Inside || Bytes!=sizeof(Result.Tower)) return false;
                std::memcpy(&Result.Tower,Data+Cursor,Bytes);
                if (!Result.Tower.Valid()) return false;
                Result.HasTower=true;
            }
            else if (!std::memcmp(Tag,"AST1",4))
            {
                if (Result.Base.State.Inside || Result.Base.State.Altitude>=0 || Bytes!=sizeof(Result.Stars)) return false;
                std::memcpy(&Result.Stars,Data+Cursor,Bytes);
                if (!Result.Stars.Valid()) return false;
            }
            else if (!std::memcmp(Tag,"LUN1",4))
            {
                if (Bytes!=sizeof(Result.Moon)) return false;
                std::memcpy(&Result.Moon,Data+Cursor,Bytes);
                if (!Result.Moon.Valid(Result.Base.State)) return false;
            }
            else if (!std::memcmp(Tag,"RBW1",4))
            {
                if (Result.Base.State.Inside || Bytes!=sizeof(Result.Rainbow)) return false;
                std::memcpy(&Result.Rainbow,Data+Cursor,Bytes);
                if (!Result.Rainbow.Valid()) return false;
            }
            else if (!std::memcmp(Tag,"ATM",3) && Tag[3]>='1' && Tag[3]<='4')
            {
                const bool Local=Tag[3]=='2' || Tag[3]=='4';
                const bool Visibility=Tag[3]>='3';
                const U32 Prefix=sizeof(Air)+(Local ? sizeof(Pavement) : 0u);
                if (Result.HasAir || Bytes!=Prefix+(Visibility ? sizeof(Result.Horizon) : 0u)) return false;
                std::memcpy(&Result.Atmosphere,Data+Cursor,sizeof(Air));
                if (!Result.Atmosphere.Valid(Result.Base.State)) return false;
                Result.HasAir=true;
                if (Local)
                {
                    std::memcpy(&Result.Ground,Data+Cursor+sizeof(Air),sizeof(Pavement));
                    if (!Result.Ground.Valid(Result.Base.State)) return false;
                    Result.HasGround=true;
                }
                if (Visibility)
                {
                    std::memcpy(&Result.Horizon,Data+Cursor+Prefix,sizeof(Result.Horizon));
                    if (!Result.Horizon.Valid()) return false;
                }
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
            else if (!std::memcmp(Tag,"NDS1",4))
            {
                if (Result.Base.State.Inside || !Result.Sites.Open(Data+Cursor,Bytes)) return false;
            }
            else if (!std::memcmp(Tag,"ONS1",4))
            {
                if (Result.Base.State.Inside || !Result.Onsong.Open(Data+Cursor,Bytes)) return false;
            }
            else if (!std::memcmp(Tag,"STR1",4))
            {
                if (Result.Base.State.Inside || !Result.Fixtures.Open(Data+Cursor,Bytes)) return false;
            }
            else if (!std::memcmp(Tag,"SHP1",4))
            {
                if (Result.Base.State.Inside || Result.Base.State.Mode==3 || !Result.Shops.Open(Data+Cursor,Bytes)) return false;
            }
            else if (!std::memcmp(Tag,"WBR1",4))
            {
                if (Result.Base.State.Inside || Result.Base.State.Mode==3 || !Result.Windbreaks.Open(Data+Cursor,Bytes)) return false;
            }
            else if (!std::memcmp(Tag,"TRY1",4))
            {
                if (!Result.Base.State.Inside || Result.Interior.Count!=1 || Bytes!=8) return false;
                U32 RoomId;
                std::memcpy(&RoomId,Data+Cursor,4);
                std::memcpy(&Result.Serving,Data+Cursor+4,4);
                if (RoomId!=Result.Base.Room.Serial || !Result.Serving) return false;
            }
            else if (!std::memcmp(Tag,"RMS1",4))
            {
                if (!Result.Base.State.Inside || Result.Serving || Bytes!=sizeof(Result.Interior)) return false;
                std::memcpy(&Result.Interior,Data+Cursor,Bytes);
                if (!Result.Interior.Valid()) return false;
            }
            else if (!std::memcmp(Tag,"HRO1",4))
            {
                if (Result.Base.State.Inside || !Result.FineRoster.Open(Data+Cursor,Bytes)) return false;
            }
            else if (!std::memcmp(Tag,"JNT1",4))
            {
                if (Result.Base.State.Inside || !Result.Roster.Open(Data+Cursor,Bytes)) return false;
            }
            else if (!std::memcmp(Tag,"MCH1",4))
            {
                if (Result.Base.State.Inside || !Result.Match.Open(Data+Cursor,Bytes)) return false;
            }
            else if (!std::memcmp(Tag,"HAN1",4) || !std::memcmp(Tag,"HAN2",4))
            {
                const bool PoolsPresent=Tag[3]=='2';
                if (Result.HasRiver || Result.Base.State.Inside ||
                    Bytes!=sizeof(Result.Han)+(PoolsPresent ? sizeof(Result.Pools) : 0u)) return false;
                std::memcpy(&Result.Han,Data+Cursor,sizeof(Result.Han));
                if (!Result.Han.Valid()) return false;
                if (PoolsPresent)
                {
                    std::memcpy(&Result.Pools,Data+Cursor+sizeof(Result.Han),sizeof(Result.Pools));
                    if (!Result.Pools.Valid()) return false;
                }
                Result.HasRiver=true;
            }
            else if (!std::memcmp(Tag,"YRD1",4))
            {
                if (Result.Base.State.Inside || !Result.Yard.Read(Data+Cursor,Bytes)) return false;
            }
            else if (!std::memcmp(Tag,"PLS1",4))
            {
                if (Result.Base.State.Mode!=1 || Result.Base.State.Inside || Bytes!=sizeof(Result.Entry)) return false;
                std::memcpy(&Result.Entry,Data+Cursor,Bytes);
                if (!Result.Entry.Valid()) return false;
                Result.HasPassage=true;
            }
            else if (!std::memcmp(Tag,"VWR1",4))
            {
                if (Result.Base.State.Mode!=1 || Result.Base.State.Inside || Bytes!=sizeof(Result.Viewer)) return false;
                std::memcpy(&Result.Viewer,Data+Cursor,Bytes);
                const U32 Allowed=CycleCamera | KoopScene::Hidden | KoopScene::Seated;
                if ((Result.Viewer&~Allowed) || (!(Result.Viewer&CycleCamera) && Result.Viewer!=KoopScene::Seated)) return false;
            }
            else if (!std::memcmp(Tag,"HLL1",4))
            {
                if (Bytes!=sizeof(Result.Tour)) return false;
                std::memcpy(&Result.Tour,Data+Cursor,Bytes);
                if (!Result.Tour.Valid(Result.Base.State)) return false;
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
            else if (!std::memcmp(Tag,"GST",3) && Tag[3]>='1' && Tag[3]<='9')
            {
                if (Result.Gestures.Count || !Result.Gestures.Open(Data+Cursor,Bytes,Tag[3])) return false;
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
        if (Result.Tour.Id)
        {
            if (Result.Secondary.Items || Result.HasGround) return false;
            // A cooked interior also isolates the world and uses the same
            // seating and camera flags as an ordinary secondary scene.
            Result.Secondary.Options=Result.Tour.Options;
            Result.Secondary.Ambient=Result.Tour.Ambient;
        }
        const bool InScene=Result.Tour.Id || Result.Secondary.Items;
        if (!KoopRoster::Matches(Result.Roster,Result.FineRoster)) return false;
        if (Result.Roster.Rows && (!Result.Match.Rows || Result.Match.Info.Mesh!=Result.Roster.Field)) return false;
        if (Result.Match.Rows && (Result.Secondary.Items ||
            (Result.Match.Info.Kind==KoopMatch::Dome)!=(Result.Tour.Id!=0))) return false;
        if (Result.HasPassage && (Result.Viewer || InScene)) return false;
        if ((Result.Viewer || Result.Yard.Flags || Result.HasRiver || Result.HasTower) && InScene) return false;
        if (Result.Rainbow.Amount && (InScene || !Result.HasAir)) return false;
        if ((Result.Moon.Distance || Result.Stars.Revision || Result.Horizon.End) && InScene) return false;
        if (InScene && (Result.NightSky.Stars || Result.Meadow.Count || Result.Turbines.Valid())) return false;
        const U32 Extra=Result.Turbines.Valid()?6u:
            (Result.Meadow.Count || Result.VehicleTint.Count || Result.WalkCount)?5u:U32(Result.NightSky.Stars!=nullptr);
        if (N>11u+Extra+U32(Result.HasPassage)+U32(Result.Stars.Revision!=0)+U32(Result.Moon.Distance>0)+U32(Result.Rainbow.Amount>0)+U32(Result.Viewer!=0)+U32(Result.Yard.Flags!=0)+U32(Result.Shops.Count!=0)+
              U32(Result.Windbreaks.Count!=0)+U32(Result.Onsong.Rows!=nullptr)+
              U32(Result.Sites.Active!=0)+U32(Result.FineRoster.Rows!=nullptr)+U32(Result.HasTower)+U32(Result.HasRiver)+U32(Result.Match.Rows!=nullptr)+U32(Result.Roster.Rows!=nullptr)) return false;
        if (InScene && (Result.Transport.Count || Result.Activities.Count || Result.Fixtures.Count ||
                        Result.Shops.Count || Result.Windbreaks.Count || Result.Onsong.Rows || Result.Sites.Active)) return false;
        if (Result.Labels.Items && !Result.Fixtures.Count) return false;
        if (PaintBytes && !Result.Transport.Bind(PaintBytes,PaintLength)) return false;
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
        if (Result.Gestures.Count)
        {
            if (!Result.FaceCount || Result.Base.State.Mode!=1 || Result.Base.State.Inside ||
                InScene) return false;
            U32 J=0;
            for (U32 I=0;I<Result.Gestures.Count;++I)
            {
                const auto& Action=Result.Gestures.List[I];
                const auto& H=Action.H;
                while (J<Result.Count && Result.At(J).Index<H.Index) ++J;
                if (J>=Result.Count || Result.At(J).Index!=H.Index) return false;
                const auto A=Result.Base.At(H.Index);
                if (H.Id!=A.Id) return false;
                const auto* C=Result.Closeup(H.Index);
                if (H.Revision && (!C || H.Revision!=C->Revision)) return false;
                U32 Prefix,Row;
                const auto G=Result.At(J);
                const auto Screen=[](float R){return R>=20 && R<24;};
                const auto CanMove=[&](float R) {return R<20 || (Action.Reading() && Screen(R)) || (!Action.Load() && (H.Moving==3 || Action.IsUmbrella() || Action.IsFolding()) && R>=32 && R<48);};
                if (H.Moving && (!Split(A.Model,Prefix,Row) || !CanMove(float(Row)) || (G.Weight && !CanMove(G.From)) ||
                    (Action.Reading() && !Screen(float(Row)) && !(G.Weight && Screen(G.From))) ||
                    (Action.IsSkewer() && (Row<16 || G.Weight))))
                    return false;
            }
        }
        *this=Result;
        return true;
    }
};
}
