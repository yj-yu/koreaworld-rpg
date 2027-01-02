#pragma once
#include <algorithm>
#include <cmath>
#include <cstdint>

// One tileable volume for every view of the country. Baked once on
// the editor host. The vertical profile, advection and weather live in
// the cloud material and can change without touching the texture.
namespace KoopClouds
{
struct Field
{
    static constexpr int Size=64;
    static constexpr int Bytes=4*Size*Size*Size;
    using U=std::uint32_t;

    static U Seed(int X,int Y,int Z,int Cells,U Salt)
    {
        const auto Wrap=[=](int K){return U((K%Cells+Cells)%Cells);};
        U H=Wrap(X)*0x8da6b343u+Wrap(Y)*0xd8163841u+Wrap(Z)*0xcb1ab31fu+Salt;
        H=(H^(H>>16u))*0x7feb352du;
        H=(H^(H>>15u))*0x846ca68bu;
        return H^(H>>16u);
    }
    static double Noise(double X,double Y,double Z,int Cells,U Salt)
    {
        X*=Cells;Y*=Cells;Z*=Cells;
        const int A=int(std::floor(X)),B=int(std::floor(Y)),C=int(std::floor(Z));
        const auto Ease=[](double T){return T*T*T*(T*(T*6.-15.)+10.);};
        const double S=Ease(X-A),T=Ease(Y-B),R=Ease(Z-C);
        double V=0.;
        for (int K=0;K<=1;++K)
        for (int J=0;J<=1;++J)
        for (int I=0;I<=1;++I)
            V+=(I?S:1.-S)*(J?T:1.-T)*(K?R:1.-R)*(Seed(A+I,B+J,C+K,Cells,Salt)/4294967296.);
        return V;
    }
    static double Billow(double X,double Y,double Z,int Cells,U Salt)
    {
        X*=Cells;Y*=Cells;Z*=Cells;
        const int A=int(std::floor(X)),B=int(std::floor(Y)),C=int(std::floor(Z));
        double Best=1.;
        for (int K=C-1;K<=C+1;++K)
        for (int J=B-1;J<=B+1;++J)
        for (int I=A-1;I<=A+1;++I)
        {
            const U H=Seed(I,J,K,Cells,Salt);
            const double DX=I+((H&1023u)+.5)/1024.-X;
            const double DY=J+(((H>>10u)&1023u)+.5)/1024.-Y;
            const double DZ=K+(((H>>20u)&1023u)+.5)/1024.-Z;
            Best=std::min(Best,DX*DX+DY*DY+DZ*DZ);
        }
        return 1.-std::sqrt(Best);
    }
    static void Texel(double X,double Y,double Z,std::uint8_t* BGRA)
    {
        const auto Pack=[](double V){return std::uint8_t(std::clamp(V,0.,1.)*255.+.5);};
        const double Body=.64*Noise(X,Y,Z,5,41)+.26*Noise(X,Y,Z,10,73)+.10*Noise(X,Y,Z,21,109);
        const double Bubbles=.71*Billow(X,Y,Z,7,101)+.29*Billow(X,Y,Z,15,127);
        BGRA[2]=Pack(Body);
        BGRA[1]=Pack(Bubbles);
        BGRA[0]=Pack(Billow(X,Y,Z,19,1271));
        BGRA[3]=Pack(Noise(X,Y,Z,7,1123));
    }
    static void Bake(std::uint8_t* BGRA)
    {
        for (int K=0;K<Size;++K)
        for (int J=0;J<Size;++J)
        for (int I=0;I<Size;++I)
            Texel((I+.5)/Size,(J+.5)/Size,(K+.5)/Size,BGRA+4*(I+Size*(J+Size*K)));
    }
};
}
