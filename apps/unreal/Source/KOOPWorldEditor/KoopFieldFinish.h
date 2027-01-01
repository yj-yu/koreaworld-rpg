#pragma once

#include <cmath>
#include <cstddef>
#include <cstdint>
#include <vector>

// Editor only. Two periodic height fields serve every baseball ground.
// The browser's sheet still owns the layout, markings and grass colour.
namespace KoopFieldFinish
{
enum class Surface { Blades, Clay };

constexpr int Edge(Surface Kind) { return Kind==Surface::Blades ? 512 : 256; }
constexpr std::size_t Bytes(Surface Kind) { return std::size_t(Edge(Kind))*Edge(Kind)*4; }

// Independent of the game clock and of the order of stadium imports.
struct Stream
{
    std::uint32_t State;
    float Next()
    {
        State=State*747796405u+2891336453u;
        const std::uint32_t Word=((State>>((State>>28u)+4u))^State)*277803737u;
        return float(((Word>>22u)^Word)>>8u)*(1.f/16777216.f);
    }
};

inline std::uint8_t Pack(float V)
{
    return V<=0.f ? 0 : V>=1.f ? 255 : std::uint8_t(V*255.f+.5f);
}

// BGRA8. R and G hold signed slopes, B the local tone and A the pile
// density. Linear mip filtering averages opposing slopes to a flat plane.
inline bool Paint(Surface Kind,std::uint8_t* Dest,std::size_t Size)
{
    if (!Dest || Size!=Bytes(Kind)) return false;
    const bool Grass=Kind==Surface::Blades;
    const int N=Edge(Kind);
    struct Cell { float Height=0.f,Tone=0.f; };
    std::vector<Cell> Pixels(N*N);
    auto At=[&](int X,int Y)->Cell& { return Pixels[((Y+N)%N)*N+(X+N)%N]; };
    Stream Rand{Grass ? 39869u : 15733u};
    // Lay the cut blades in overlapping swaths. Roll soil at two scales.
    // Splash over opposite edges before differentiating across the seam.
    const int Count=Grass ? 14700 : 9900;
    for (int I=0; I<Count; ++I)
    {
        const bool Clod=!Grass && I<640;
        const float X=Rand.Next()*N,Y=Rand.Next()*N;
        const float Angle=Grass ? (Rand.Next()-.5f)*2.81f+.27f*std::sin(X*(6.2831853f/N)) :
            Rand.Next()*3.14159265f;
        const float U=std::cos(Angle),V=std::sin(Angle);
        const float Width=Grass ? .78f+Rand.Next()*1.46f :
            (Clod ? 3.8f+Rand.Next()*4.2f : .77f+Rand.Next()*1.78f);
        const float Length=Grass ? 3.8f+Rand.Next()*6.4f : Width*(1.02f+.61f*Rand.Next());
        const float Bend=Grass ? (Rand.Next()-.5f)*Width*1.6f : 0.f;
        const float Relief=Grass ? .32f+.72f*Rand.Next() : (.46f+Rand.Next())*(Clod ? .66f : .33f);
        const float Shade=Rand.Next()-.5f;
        const int Reach=int(Length+Width+std::abs(Bend))+1;
        for (int Y0=int(Y)-Reach; Y0<=int(Y)+Reach; ++Y0)
        {
            for (int X0=int(X)-Reach; X0<=int(X)+Reach; ++X0)
            {
                const float H=float(X0)-X,K=float(Y0)-Y;
                const float T=(H*V+K*U)/Length;
                if (std::abs(T)>=1.f) continue;
                const float R=((H*U-K*V)+Bend*T*T)/Width*(Grass ? 1.17f+.55f*T : 1.f);
                const float W=1.f-(R*R+T*T);
                if (W<=0.f) continue;
                Cell& Point=At(X0,Y0);
                const float Mask=W*W;
                Point.Height+=Mask*Relief;
                Point.Tone+=Mask*Shade;
            }
        }
    }

    for (int Y=0; Y<N; ++Y)
    {
        for (int X=0; X<N; ++X)
        {
            const Cell& Point=At(X,Y);
            const float Gain=Grass ? .36f : .65f;
            *Dest++=Pack(.5f+Point.Tone*(Grass ? .57f : .65f));
            *Dest++=Pack(.5f+(At(X,Y-1).Height-At(X,Y+1).Height)*Gain);
            *Dest++=Pack(.5f+(At(X-1,Y).Height-At(X+1,Y).Height)*Gain);
            *Dest++=Pack(Point.Height*(Grass ? 1.2f : 1.42f));
        }
    }
    return true;
}
}
