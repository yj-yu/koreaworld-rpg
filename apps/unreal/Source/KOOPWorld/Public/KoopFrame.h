#pragma once

#include "KoopMesh.h"

// Wire records keep UE headers out of simulation, conversion and unit tests.
// Coordinates are local centimetres, +X north, +Y east and +Z up.
namespace KoopLive
{
using U32 = std::uint32_t;
using I32 = std::int32_t;
using Byte = std::uint8_t;
struct Position { float X, Y, Z; };
struct Camera { Position Eye, Ahead, Up; float VerticalFov, Aspect; };
struct Actor
{
    U32 Id, Type;
    Position At;
    float Yaw, Speed;
    float Scale;
    char Model[32];
    float Pitch, Roll, Spin, Steer;
    U32 Signal;
};
struct Frame
{
    char Tag[4];
    U32 Session, Serial;
    I32 East, South;
    U32 Mode, Count, Simulation;
    Position Player;
    float Yaw;
    Camera View;
    float Altitude, Azimuth, Hour, Wet, Snow, Cloud;
    U32 HasSun, Weather, Inside;
    char Model[32];
    float Pitch, Roll;
    float MoonAltitude, MoonAzimuth, MoonFraction;
    Position Wind;
    float Steer, Spin, Brake;
    U32 HasWheels;
    float Thrust;
    float PlayerScale;
    U32 Outfit;
    float Stride;
};
struct Input { char Tag[4]; U32 Session, Serial, Mask, LookX, LookY; };
// Only indoor frames append this section, immediately after the actor array.
struct Interior { U32 Serial, Count; float Ambient; U32 Reserved; };
struct Lamp { Position At, Colour; float Intensity, Radius; };
// The fleet source faces +Z in Three.js. The game's attach() rotates it
// half a turn inside the driving root. Preserve that local rotation even
// when the car pitches or leans. Pedestrians and traffic keep their axes.
struct Rotation { float Pitch, Yaw, Roll; };
inline Rotation DrivenMesh(const Frame& F) { return {-F.Pitch,F.Yaw+180.f,-F.Roll}; }
struct Rotor { double X,Y,Z,W; };
struct Plume { double Width, Length; };
// setThrust in src/suit.js. The baked plume is .64 metres long and there is
// none while the jets are off. Local Y is east in cm, the source uses metres.
inline Plume Jet(double Thrust, double Seconds, double East)
{
    if (!(Thrust > .02)) return {0.,0.};
    const double Length = (.25+1.3*Thrust)*(.9+.1*std::sin(Seconds*40+East*.5));
    return {.71+.29*Thrust,Length/.64};
}
// Y steering then X roll in the original model becomes a negative Z
// rotation multiplied by a negative Y rotation in the UE basis.
inline Rotor Wheel(double Steer, double Spin)
{
    const double S = std::sin(Steer*.5), C = std::cos(Steer*.5);
    const double U = std::sin(Spin*.5), V = std::cos(Spin*.5);
    return {-S*U,-C*U,-S*V,C*V};
}
static_assert(sizeof(Interior) == 16 && sizeof(Lamp) == 32, "Unexpected room padding");
static_assert(sizeof(Frame) == 224 && sizeof(Actor) == 84 && sizeof(Input) == 24, "Unexpected frame padding");

inline bool Setup(const Byte* P, std::size_t Size, const char* Code)
{
    const std::uint16_t One = 1;
    return P && Size >= 4 && *reinterpret_cast<const Byte*>(&One) == 1 && !std::memcmp(P, Code, 4);
}
inline bool ModelName(const char* Text)
{
    for (unsigned I = 0; I < 32; ++I)
    {
        const char C = Text[I];
        if (!C) return true;
        if (!(C == '-' || C == '_' || (C >= '0' && C <= '9') ||
              (C >= 'a' && C <= 'z') || (C >= 'A' && C <= 'Z'))) return false;
    }
    return false;
}
inline float Dot(Position A, Position B) { return A.X*B.X + A.Y*B.Y + A.Z*B.Z; }
inline bool Valid(Position P) { return std::isfinite(Dot(P, P)); }
inline bool Level(float X) { return X >= 0 && X <= 1; }

// The traffic simulation has already phased the turn and brake bits. Keep
// individual vehicles independent even when they share one instanced mesh.
struct BeamState { float Low, Tail, Amber; };
// refreshParked writes both siren phases together. Moving traffic uses
// only one phase at a time, including during a stop at a red light.
inline bool ParkedSignal(U32 Signal) { return Signal == 24u; }
inline BeamState RoadBeam(float Night, U32 Weather, float Brake, U32 Signal, int Side)
{
    if (ParkedSignal(Signal)) return {};
    const float Low = (Weather == 1 || Weather == 2 || Weather == 3) && Night < .30f ? .30f : Night;
    const float Stop = (Signal & 4u) ? 1.f : Brake;
    const auto Turn = (Side > 0 ? 1u : Side < 0 ? 2u : 3u);
    return {Low,.18f*Low+.82f*Stop,(Signal & Turn) ? 1.f : 0.f};
}

class Packet
{
    const Byte* Rows = nullptr;
public:
    Frame State{};
    Interior Room{};
    Lamp Light(U32 I) const
    {
        Lamp Result{};
        if (Rows && I < Room.Count)
            std::memcpy(&Result, Rows + std::size_t(State.Count)*sizeof(Actor) + sizeof(Interior) +
                         std::size_t(I)*sizeof(Lamp), sizeof(Lamp));
        return Result;
    }
    Actor At(std::size_t I) const
    {
        Actor Result{};
        if (Rows && I < State.Count) std::memcpy(&Result, Rows + I*sizeof(Actor), sizeof(Actor));
        return Result;
    }
    bool Open(const Byte* P, std::size_t Size)
    {
        *this = Packet{};
        if (Size < sizeof(Frame) || !Setup(P, Size, "KWF4")) return false;
        Frame F;
        std::memcpy(&F, P, sizeof(F));
        const auto& V = F.View;
        if (!F.Session || !F.Serial || !F.Simulation || F.Mode < 1 || F.Mode > 3 ||
            sizeof(Frame) + std::uint64_t(F.Count)*sizeof(Actor) > Size ||
            !ModelName(F.Model) || !std::isfinite(F.Yaw) || !Valid(F.Player) ||
            !Valid(V.Eye) || !(V.Aspect > 0 && std::isfinite(V.Aspect)) ||
            !(V.VerticalFov > 0 && V.VerticalFov < 180) ||
            !(std::abs(Dot(V.Ahead, V.Ahead)-1) < .001f && std::abs(Dot(V.Up, V.Up)-1) < .001f &&
                std::abs(Dot(V.Ahead, V.Up)) < .001f) ||
            !std::isfinite(F.Altitude) || !std::isfinite(F.Azimuth) || !std::isfinite(F.Hour) ||
            !Level(F.Wet) || !Level(F.Snow) || !Level(F.Cloud) || F.HasSun > 1 ||
            F.Weather > 4 || F.Inside > 1 || !Valid(F.Wind) || !Level(F.MoonFraction) ||
            F.HasWheels > 1 || (F.HasWheels && F.Mode != 2) ||
            !Level(F.Thrust) || (F.Thrust != 0 && F.Mode != 3) ||
            !(F.PlayerScale >= .7f && F.PlayerScale <= 1.45f) || (F.PlayerScale != 1 && F.Mode != 1) ||
            !Level(F.Stride) || ((F.Outfit || F.Stride != 0) && F.Mode != 1) ||
            !(std::abs(F.Steer) <= 1.6f && std::abs(F.Spin) <= 3.142f && Level(F.Brake)) ||
            !std::isfinite(F.Pitch) || !std::isfinite(F.Roll) || !std::isfinite(F.MoonAzimuth) ||
            !(F.MoonAltitude >= -90 && F.MoonAltitude <= 90)) return false;
        const Byte* Data = P + sizeof(Frame);
        const std::size_t AtRoom = sizeof(Frame)+std::size_t(F.Count)*sizeof(Actor);
        Interior R{};
        if (F.Inside)
        {
            if (Size-AtRoom < sizeof(R)) return false;
            std::memcpy(&R,P+AtRoom,sizeof(R));
            if (!R.Serial || R.Reserved || !Level(R.Ambient) ||
                Size-AtRoom != sizeof(R) + std::uint64_t(R.Count)*sizeof(Lamp)) return false;
            for (U32 I=0; I<R.Count; ++I)
            {
                Lamp L;
                std::memcpy(&L,P+AtRoom+sizeof(R)+std::size_t(I)*sizeof(L),sizeof(L));
                if (!Valid(L.At) || !Valid(L.Colour) || L.Colour.X < 0 || L.Colour.Y < 0 || L.Colour.Z < 0 ||
                    !(L.Intensity >= 0 && std::isfinite(L.Intensity) &&
                      L.Radius > 0 && std::isfinite(L.Radius))) return false;
            }
        }
        else if (Size != AtRoom) return false;
        for (U32 I = 0; I < F.Count; I++)
        {
            Actor A;
            std::memcpy(&A, Data + std::size_t(I)*sizeof(Actor), sizeof(A));
            if (!A.Id || (A.Type != 1 && A.Type != 2) || !Valid(A.At) || !ModelName(A.Model) ||
                !(A.Scale > 0 && std::isfinite(A.Scale)) ||
                !std::isfinite(A.Pitch) || !std::isfinite(A.Roll) || A.Signal > 31 ||
                !(std::abs(A.Spin) <= 6.284f && std::abs(A.Steer) <= 1.6f) ||
                !std::isfinite(A.Yaw) || !std::isfinite(A.Speed)) return false;
        }
        State = F;
        Room = R;
        Rows = Data;
        return true;
    }
};

// Each section has a closed surface type and an independent KWM1 mesh.
// The callback runs only after the entire packet passes the structural check.
enum class Surface : U32 { Terrain, Water, Road, Wall, Glass, Shop, Detail, Model, Count };
struct Region { char Tag[4]; I32 East, South; U32 Count; };
struct Section { U32 Kind, Length; };
static_assert(sizeof(Region) == 16 && sizeof(Section) == 8, "Unexpected region padding");

class Tile
{
    const Byte* Data = nullptr;
public:
    Region Header{};
    bool Open(const Byte* P, std::size_t Size, I32 East, I32 South)
    {
        *this = Tile{};
        Region H;
        if (Size < sizeof(H) || !Setup(P, Size, "KWR1")) return false;
        std::memcpy(&H, P, sizeof(H));
        if (H.East != East || H.South != South || !H.Count) return false;
        std::size_t At = sizeof(H);
        for (U32 I = 0; I < H.Count; I++)
        {
            Section S;
            if (Size-At < sizeof(S)) return false;
            std::memcpy(&S, P+At, sizeof(S));
            At += sizeof(S);
            KoopGeometry::View Mesh;
            if (S.Kind >= U32(Surface::Count) || Size-At < S.Length || !Mesh.Open(P+At, S.Length)) return false;
            At += S.Length;
        }
        if (Size != At) return false;
        Header = H;
        Data = P + sizeof(Header);
        return true;
    }
    template<class Accept> void Each(Accept Use) const
    {
        const Byte* P = Data;
        for (U32 I = 0; I < Header.Count; I++)
        {
            Section S;
            std::memcpy(&S, P, sizeof(S));
            P += sizeof(S);
            KoopGeometry::View Mesh;
            if (!Mesh.Open(P, S.Length)) return;
            Use(Surface(S.Kind), Mesh);
            P += S.Length;
        }
    }
};
}
