#include "../Source/KOOPWorldEditor/KoopNamsan.h"
#include <cassert>
#include <fstream>
#include <iostream>
#include <iterator>

int main()
{
    using namespace KoopNamsan;
    std::ifstream File("tower.kwm",std::ios::binary);
    assert(File);
    std::vector<std::uint8_t> Raw((std::istreambuf_iterator<char>(File)),{});
    Source Input;
    assert(Input.Open(Raw.data(),Raw.size()));
    Tower Model;
    assert(Model.Form(Input));
    assert(Model.Beams==910 && Model.Bays==288 && Model.Indices>3000000 && Model.Indices<4500000);
    Beam BeamTest;
    assert(!BeamTest.Read(Input,Input.Indices-21));
    assert(!Model.Form(Input));
    Vec Low=Position(Input.At(0)),High=Low;
    for (Id I=1;I<Input.Vertices;++I)
    {
        const auto V=Input.At(I);
        for (int K=0;K<3;++K)
        {
            Low[K]=std::min(Low[K],double(V.P[K]));
            High[K]=std::max(High[K],double(V.P[K]));
        }
    }
    unsigned Extremes=0;
    for (Id I=0;I<Model.Vertices;++I)
    {
        const auto& V=Model.At(I);
        for (int K=0;K<3;++K)
        {
            assert(V.P[K]>=Low[K]-.5 && V.P[K]<=High[K]+.5);
            if (V.P[K]==Low[K]) Extremes|=1u<<K;
            if (V.P[K]==High[K]) Extremes|=8u<<K;
        }
        for (float U:V.UV) assert(U>=0.f && U<=1.f);
        assert(std::abs(Length(Normal(V))-1.)<.02);
    }
    assert(Extremes==63);
    // Exercise this cook's local 1/16 cm position grid at the sharp
    // corners where a window gasket runs into a crossbar.
    auto Grid=[](const Point& V)
    {
        Vec P=Position(V);
        for (double& X:P) X=std::floor(X*16.+.5)/16.;
        return P;
    };
    for (Id I=0;I<Model.Indices;I+=3)
    {
        for (Id K=0;K<3;++K) assert(Model.Index(I+K)<Model.Vertices);
        const auto& A=Model.At(Model.Index(I));
        const auto& B=Model.At(Model.Index(I+1));
        const auto& C=Model.At(Model.Index(I+2));
        const Vec Face=Cross(Delta(Position(C),Position(A)),Delta(Position(B),Position(A)));
        const Vec Average=Add(Add(Normal(A),Normal(B)),Normal(C));
        assert(Length(Face)>.00001 && Dot(Face,Average)>0.);
        const Vec Rounded=Cross(Delta(Grid(C),Grid(A)),Delta(Grid(B),Grid(A)));
        assert(Length(Rounded)>.00001 && Dot(Unit(Rounded),Average)>.75);
    }
    for (Id I=0;I<Input.Vertices;++I) std::memset(Raw.data()+16+I*sizeof(Point)+6*sizeof(float),0,2*sizeof(float));
    Tower Fallback;
    assert(!Fallback.Form(Input));
    std::cout<<"[PASS] Namsan steel "<<Model.Beams<<" members, "<<Model.Bays<<" window bays, "<<Model.Indices/3<<" triangles and original bounds\n";
}
