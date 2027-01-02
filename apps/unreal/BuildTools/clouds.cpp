#include "../Source/KOOPWorld/KoopCloudFlow.h"
#include "../Source/KOOPWorldEditor/KoopCloudField.h"
#include <cassert>
#include <cstring>
#include <iostream>
#include <vector>

using namespace KoopClouds;

static double Difference(double A,double B)
{
    return std::remainder(A-B,65536.);
}

static void Crossings()
{
    KoopLive::Frame F{};
    F.Session=210;
    F.Wind={-4.f,7.f,1.f};
    Flow Clouds;
    const auto Start=Clouds.Follow(F,0.,.38f,true);
    auto Now=Start;
    assert(Clouds.Visible);
    for (int I=1;I<=7200;++I)
    {
        F.Simulation+=I%5 ? 1 : 4;
        // Dropping packets does not change the integrated wind.
        F.South=(I*5)%1999-999;
        F.East=(I*7)%1999-999;
        Now=Clouds.Follow(F,I/60.,.38f,true);
        assert(std::abs(Difference(Now.NorthMetres+F.South*1000.,4.*I/60.))<.0021);
        assert(std::abs(Difference(Now.EastMetres-F.East*1000.,-7.*I/60.))<.0021);
    }
    F.Wind={82,0,-100};
    const auto Pause=Clouds.Follow(F,120.2,.018f,true);
    assert(Pause.NorthMetres==Now.NorthMetres && Pause.EastMetres==Now.EastMetres && Clouds.Visible);
    ++F.Simulation;
    auto Last=Clouds.Follow(F,140.,.4f,false);
    assert(Last.NorthMetres==Pause.NorthMetres && !Clouds.Visible);
    ++F.Simulation;
    Last=Clouds.Follow(F,140.25,.018f,true);
    assert(std::abs(Difference(Last.NorthMetres,Pause.NorthMetres)+20.)<.003 && !Clouds.Visible);
    F.Session++;
    const auto Restart=Clouds.Follow(F,141.,1.f,true);
    assert(Clouds.Visible && Restart.Cover==1.f);
    assert(!Difference(Restart.NorthMetres,-F.South*1000.));
    assert(!Difference(Restart.EastMetres,F.East*1000.));
    Clouds.Follow(F,141.2,.005f,true);
    assert(!Clouds.Visible);
}

int main()
{
    Crossings();
    std::vector<std::uint8_t> Pixels(Field::Bytes);
    Field::Bake(Pixels.data());
    double Sum[4]{},Square[4]{};
    for (int I=0;I<Field::Bytes;++I)
    {
        const double V=Pixels[I]/255.;
        Sum[I%4]+=V;
        Square[I%4]+=V*V;
    }
    for (int K=0;K<4;++K)
    {
        const double Mean=Sum[K]*4./Field::Bytes;
        const double Sigma=std::sqrt(Square[K]*4./Field::Bytes-Mean*Mean);
        assert(Mean>.4 && Mean<.6 && Sigma>.08 && Sigma<.28);
    }
    // Check all three seams at off-centre floating-point coordinates.
    for (int I=0;I<1024;++I)
    {
        const double X=I/1024.,Y=(I*357%1024)/1024.,Z=(I*519%1024)/1024.;
        std::uint8_t A[4],B[4];
        Field::Texel(X,Y,Z,A);
        for (int K=0;K<3;++K)
        {
            Field::Texel(X+int(K==0),Y-int(K==1),Z+2*int(K==2),B);
            assert(std::memcmp(A,B,4)==0);
        }
    }
    std::cout<<"[PASS] Cloud volume "<<Pixels.size()<<" bytes, 3072 periodic samples, 7200 rebases and pause\n";
}
