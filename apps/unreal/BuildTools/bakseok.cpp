#include "../Source/KOOPWorld/Public/KoopReliefLevels.h"
#include "../Source/KOOPWorldEditor/KoopBakseok.h"
#include <cassert>
#include <cstring>
#include <fstream>
#include <iostream>
#include <iterator>

using namespace KoopJeongjeon;
static_assert(KoopSurfaces::HasRaster(KoopSurfaces::EFinish::Bakseok));

static void Check(const View& Source,bool Street)
{
    using namespace KoopGate;
    Court Cut;
    assert(Cut.Form(Source,Street));
    assert(Cut.Upper==138 && Cut.Lower==133 && Cut.Stones==10576);
    assert(Cut.Indices/3<(Street ? 135000u : 1750000u));

    std::vector<Bed> Beds;
    std::vector<bool> Taken(Source.Indices/3,false);
    assert(FindBeds(Source,Beds,Taken));
    // The stairs, spirit path, plinths, mortar floor and gallery are
    // the source faces in the original order, down to every channel.
    Id At=0;
    for (Id I=0;I<Source.Indices;++I) if (!Taken[I/3])
    {
        const auto V=Source.At(Source.Index(I));
        assert(!std::memcmp(&V,&Cut.At(Cut.Index(At)),sizeof(V)));
        ++At;
    }
    assert(At==Cut.OriginalIndices && At==Source.Indices-30*Beds.size());

    const auto Old=Beds;
    FitJoints(Beds);
    double Expected=0.,Plan=0.;
    int Joins=0;
    for (std::size_t I=0;I<Beds.size();++I)
    {
        const auto& B=Beds[I];
        const Vec D=Delta(B.High,B.Low);
        Expected+=D[0]*D[1];
        assert(B.High[2]==Old[I].High[2]);
        for (int K=0;K<4;++K)
        {
            const auto Axis=1-K%2;
            double Shift=std::abs(B.Corner(K)[Axis]-Old[I].Corner(K)[Axis]);
            assert(B.Join[K] ? Shift>3.2 && Shift<3.3 : Shift==0.);
            if (B.Join[K]) ++Joins;
        }
        for (std::size_t J=0;J<I;++J)
        {
            const auto& Q=Beds[J];
            if (Q.High[2]!=B.High[2]) continue;
            // Three pairs share a clipped edge at the foot of the stairs.
            // A fitted joint may narrow but can never add an intersection.
            auto Gap=[](const Bed& Left,const Bed& Right)
            {
                return std::max({Left.Low[0]-Right.High[0],Right.Low[0]-Left.High[0],
                    Left.Low[1]-Right.High[1],Right.Low[1]-Left.High[1]});
            };
            const double Original=Gap(Old[I],Old[J]);
            assert(Original==0. ? Gap(B,Q)==0. : Gap(B,Q)>.63);
        }
    }
    assert(Joins==839);
    for (Id T=At;T<Cut.Indices;T+=3)
    {
        const auto& A=Cut.At(Cut.Index(T));
        const auto& B=Cut.At(Cut.Index(T+1));
        const auto& C=Cut.At(Cut.Index(T+2));
        const auto N=Cross(Delta(Position(C),Position(A)),Delta(Position(B),Position(A)));
        assert(Length(N)>.01);
        const bool Top=A.UV[0]>1.f;
        assert(Top ? N[2]>0. : std::abs(N[2])<.00001);
        if (Top) Plan+=.5*N[2];
        for (const auto* V:{&A,&B,&C})
        {
            assert(std::abs(Length(Normal(*V))-1.)<.00001 && Dot(Unit(N),Normal(*V))>.6);
            assert((V->UV[0]>1.f)==Top);
            if (!Top) continue;
            assert(V->Tags[0]>0.f && V->Tags[0]<=1.f && V->Tags[1]>=0.f && V->Tags[1]<=1.f);
            const double Height=V->P[2]>0 ? 143.52229309082031 : -51.223724365234375;
            assert(V->P[2]<=Height && V->P[2]>=Height-1.361);
        }
    }
    assert(std::abs(Plan-Expected)<50.);
    std::cout<<"[PASS] Jongmyo "<<(Street ? "street" : "close")<<", "<<Cut.Stones<<" stones, "
        <<Joins<<" adjoining edges, "<<Cut.Indices/3<<" triangles\n";
}

int main()
{
    std::ifstream In("bakseok.kwm",std::ios::binary);
    assert(In);
    std::vector<std::uint8_t> Bytes((std::istreambuf_iterator<char>(In)),std::istreambuf_iterator<char>());
    View Source;
    assert(Source.Open(Bytes.data(),Bytes.size()));
    Check(Source,false);
    Check(Source,true);
    const float Occupied=.1f;
    std::memcpy(Bytes.data()+16+6*sizeof(float),&Occupied,sizeof(float));
    assert(Source.Open(Bytes.data(),Bytes.size()));
    Court Fallback;
    assert(!Fallback.Form(Source,false) && !Fallback.Vertices);
}
