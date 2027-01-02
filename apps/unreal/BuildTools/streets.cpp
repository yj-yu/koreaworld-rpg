#include "../Source/KOOPWorld/Public/KoopRoad.h"
#include "../Source/KOOPWorld/Public/KoopFrame.h"
#include <cassert>
#include <fstream>
#include <iostream>
#include <iterator>
#include <string>
#include <vector>

using U=std::uint32_t;
void RoundTrip(const KoopGeometry::Vertex& V)
{
    const KoopRoad::Survey S(V);
    const bool Signed=(V.Colour[1]-.125f)*4194304.f!=std::floor((V.Colour[1]-.125f)*4194304.f);
    assert(S.LineX>=0 && S.LineX<=2047 && S.LineY>=512 && S.LineY<=(Signed ? 1535 : 1023));
    assert((S.LineY>=1024)==Signed);
    assert(S.MarkX>=0 && S.MarkX<=2047 && S.MarkY>=0 && S.MarkY<=2047);
    const U Code=(U(S.LineX)&511u)+((U(S.LineY)&511u)<<9u);
    const U Dash=U(S.MarkX)+(U(S.MarkY)<<11u)+((U(S.LineX)>>9u)<<22u);
    assert((V.Colour[1]-.125f)*4194304.f==float(Code)+(Signed ? .25f : 0.f));
    assert(V.Colour[3]*16777216.f==float(Dash));
    assert(std::abs(S.G-(S.R+S.B)*.5f)<1e-6f);
}

int main(int argc,char** argv)
{
    assert(argc==4 || argc==5);
    const int Bed=argc==5?std::stoi(argv[4]):0;
    assert(Bed>=0 && Bed<=3);
    KoopGeometry::Vertex V{};
    V.Tags[0]=724.0625f;
    V.Colour[0]=.153f;
    V.Colour[2]=.165f;
    for (U N=0;N<16777216u;N++)
    {
        V.Colour[1]=.125f+float(N%262144u)/4194304.f;
        V.Colour[3]=float(N)/16777216.f;
        RoundTrip(V);
        V.Colour[1]+=.25f/4194304.f;
        RoundTrip(V);
    }
    V.Colour[1]=.125f+.5f/4194304.f;
    assert(!KoopRoad::Survey(V).LineY);
    V.Colour[1]=.125f;
    V.Colour[3]=1;
    assert(!KoopRoad::Survey(V).LineY);
    V.Colour[3]=0;
    V.Colour[1]=.1875f;
    assert(!KoopRoad::Survey(V).LineY);
    V.Tags[0]=2.25f;
    V.Colour[3]=.5625f;
    assert(KoopRoad::Survey(V).LineX==8);
    V.Tags[1]=8.25f;
    V.Colour[3]=1;
    for (int Mm=0;Mm<=12000;Mm++)
    {
        const float Width=Mm*.001f;
        V.Tags[0]=1.f+Width/64.f;
        const KoopRoad::Survey Lane(V);
        assert(std::abs(Lane.LineX-Width)<.000005f && Lane.LineY==0);
    }
    V.Tags[1]=.3619f;
    assert(!KoopRoad::Survey(V).LineX);
    for (int Tag=-19;Tag<=-15;++Tag)
    {
        V.Tags[0]=float(Tag);
        for (int I=-3200;I<=3200;++I)
        {
            V.UV[1]=float(I)*.1139f;
            const KoopRoad::Survey S(V);
            if (Tag==-19 || Tag==-15) assert(S.LineX==0);
            else
            {
                assert(S.LineY==0 && S.MarkX==0 && S.MarkY==0 && std::abs(S.LineX)<=.5f);
                assert(KoopRoad::WalkHigh(V.UV[1])+S.LineX==V.UV[1]);
            }
        }
    }
    std::ifstream F(argv[1],std::ios::binary);
    std::vector<unsigned char> Bytes{std::istreambuf_iterator<char>(F),{}};
    KoopLive::Tile Tile;
    assert(Tile.Open(Bytes.data(),Bytes.size(),std::stoi(argv[2]),std::stoi(argv[3])));
    U Vertices=0,Marked=0,Stripe=0,Ribbons=0;
    Tile.Each([&](KoopLive::Surface Kind,const KoopGeometry::View& Mesh)
    {
        if (Kind!=KoopLive::Surface::Road) return;
        for (U I=0;I<Mesh.Vertices;I++)
        {
            const auto P=Mesh.At(I);
            if (P.Tags[0]>=10)
            {
                ++Vertices;
                RoundTrip(P);
                if (P.Colour[1]>.125f || P.Colour[3]>0) ++Marked;
            }
        }
        for (U I=0;I<Mesh.Indices;I+=3)
        {
            const auto A=Mesh.At(Mesh.Index(I));
            if (A.Tags[0]>.04f && A.Tags[0]<.1f && A.UV[1]<-16.f)
            {
                for (const auto& P:{A,Mesh.At(Mesh.Index(I+1)),Mesh.At(Mesh.Index(I+2))})
                {
                    assert(P.UV[1]==A.UV[1] && P.Tags[0]==A.Tags[0]);
                    assert(P.UV[1]==-17.f || P.UV[1]==-18.f || P.UV[1]==-19.f);
                    const auto Width=500.f*P.Tags[0];
                    assert(std::abs(Width-std::round(Width))<.0001f);
                    assert(P.Colour[3]==1.f && P.Colour[0]>P.Colour[1] && P.Colour[1]>P.Colour[2]);
                    const KoopRoad::Survey S(P);
                    assert(!S.LineX && !S.LineY && !S.MarkX && !S.MarkY);
                }
                if (A.UV[1]==-16.f-Bed) ++Ribbons;
            }
            if (A.Tags[0]!=4) continue;
            const auto B=Mesh.At(Mesh.Index(I+1)),C=Mesh.At(Mesh.Index(I+2));
            const float X=(A.UV[0]+B.UV[0]+C.UV[0])/3.f;
            const float Y=(A.UV[1]+B.UV[1]+C.UV[1])/3.f,Start=8*std::floor(Y/8);
            const float End=Start+(X>1?4:3);
            for (const auto& P:{A,B,C})
                assert(P.Tags[0]==4 && P.UV[1]>=Start-.002f && P.UV[1]<=End+.002f);
            ++Stripe;
        }
    });
    if (Bed)
    {
        assert(Ribbons>0);
        std::cout<<"[PASS] KWR1 unsealed surface "<<Bed<<" on "<<Ribbons<<" triangles"<<std::endl;
        return 0;
    }
    assert(Vertices>0 && Marked>0 && Stripe>0);
    std::cout<<"[PASS] KWR1 lanes "<<Vertices<<" marked "<<Marked<<" dashed triangles "<<Stripe<<", all 24-bit patterns"<<std::endl;
}
