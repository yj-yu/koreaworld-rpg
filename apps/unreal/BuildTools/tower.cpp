#include "../Source/KOOPWorldEditor/KoopNamsan.h"
#include "../Source/KOOPWorld/Public/KoopLayers.h"
#include <cassert>
#include <limits>
#include <string>
#include <fstream>
#include <iostream>
#include <iterator>
#include <map>

static std::vector<std::uint8_t> Bytes(const std::string& Name)
{
    std::ifstream File(Name,std::ios::binary);
    assert(File);
    return {(std::istreambuf_iterator<char>(File)),{}};
}

static void Colours()
{
    KoopLayers::Frame Packet;
    for (unsigned I=0;I<4;++I)
    {
        auto Data=Bytes("tower-"+std::to_string(I)+".kxl");
        assert(Packet.Open(Data.data(),Data.size()) && Packet.HasTower);
        const auto C=Packet.Tower;
        assert(C.Valid() && (I==0 ? C.B>C.G && C.G>C.R :
                             I==1 ? C.G>C.B && C.B>C.R : C.R>C.G && C.G>C.B));
        assert((C.G>.2f)==(I==1 || I==2));
        assert(!std::memcmp(Data.data()+Data.size()-20,"NSL1",4));
        for (float Value:{-.01f,1.1f,std::numeric_limits<float>::quiet_NaN()})
        {
            std::memcpy(Data.data()+Data.size()-4,&Value,4);
            assert(!Packet.Open(Data.data(),Data.size()) && !Packet.HasTower);
        }
    }
    const auto Day=Bytes("tower-off.kxl");
    assert(Packet.Open(Day.data(),Day.size()) && !Packet.HasTower && Packet.Tower.R==0);
}

int main()
{
    Colours();
    const auto Mask=Bytes("towerlight.kwt");
    KoopTexture::View Wash;
    assert(Wash.Open(Mask.data(),Mask.size()) && Wash.Width==16 && Wash.Height==2048 && Wash.Mode==1 &&
           Wash.WrapS==1 && Wash.WrapT==1);
    const auto Energy=[&](int Column,int Row){return Wash.Pixels[4*(Column+Row*16)+1];};
    assert(Energy(1,168)>200 && Energy(3,168)<100 && Energy(13,168)==Energy(1,168));
    assert(!Energy(1,0) && !Energy(1,900) && !Energy(1,2000));
    assert(Energy(1,888)>0 && Energy(1,1152)>0);
    const auto Direction=[](float North,float East)
    {
        KoopGeometry::Vertex V{};
        V.P[0]=North-30;V.P[1]=East+200;V.P[2]=12800;
        V.N[1]=1;
        return KoopTowerLight::Project(V);
    };
    const auto E=Direction(0,550),W=Direction(0,-550);
    assert(E.U==W.U && E.V==.5f && E.Exposure==1 && W.Exposure==-1 && E.Radius==5.5f);
    assert(Direction(550,0).U==1.5f/16 && Direction(-550,0).U==13.5f/16);
    using namespace KoopNamsan;
    std::ifstream File("tower.kwm",std::ios::binary);
    assert(File);
    std::vector<std::uint8_t> Raw((std::istreambuf_iterator<char>(File)),{});
    Source Input;
    assert(Input.Open(Raw.data(),Raw.size()));
    std::ifstream Skin("tower.kwt",std::ios::binary);
    assert(Skin);
    std::vector<std::uint8_t> Ink((std::istreambuf_iterator<char>(Skin)),{});
    KoopTexture::View Paint;
    assert(Paint.Open(Ink.data(),Ink.size()));
    Concrete Chart;
    assert(!Chart.Read({}) && Chart.Read(Paint) && Chart.Windows.size()==4);
    auto Check=[&](Detail Level)
    {
        const bool Compact=Level==Detail::Compact;
        const bool Distant=Level==Detail::Distant;
        Tower Model;
        assert(!Model.Form(Input,{}));
        assert(Model.Form(Input,Paint,Level));
        assert(Model.Beams==910);
        if (!Distant) assert(Model.Bays==288 && Model.Walls==96);
        if (Distant) assert(Model.Indices/3==26920);
        else if (Compact) assert(Model.Indices<660000);
        else assert(Model.Indices>4000000 && Model.Indices<4500000);
        Beam BeamTest;
        assert(!BeamTest.Read(Input,Input.Indices-21));
        assert(!Model.Form(Input,Paint,Level));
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
        // The three courses share every point of their two seams.
        std::map<Vec,unsigned> Seams;
        unsigned Extremes=0,Shaft=0,Drum=0,Mast=0;
        for (Id I=0;I<Model.Vertices;++I)
        {
            const auto& V=Model.At(I);
            const auto Ray=KoopTowerLight::Project(V);
            assert(Ray.U>=.09f && Ray.U<=.85f && Ray.V>=0 && Ray.V<1 && std::abs(Ray.Exposure)<1.02);
            const auto* Row=Wash.Pixels+4*(int(Ray.U*16)+16*int(Ray.V*2048));
            if (Row[1]>8 && std::abs(Row[2]*16.f/255.f-Ray.Radius)<1.f && Ray.Exposure>.5f)
            {
                if (V.P[2]<10000) ++Shaft;
                else if (V.P[2]<13700) ++Drum;
                else ++Mast;
            }
            if (V.UV[0]*1024<229 && (std::abs(V.P[2]-4000)<.5 || std::abs(V.P[2]-7200)<.5))
                ++Seams[Position(V)];
            for (int K=0;K<3;++K)
            {
                assert(V.P[K]>=Low[K]-.5 && V.P[K]<=High[K]+.5);
                if (V.P[K]==Low[K]) Extremes|=1u<<K;
                if (V.P[K]==High[K]) Extremes|=8u<<K;
            }
            for (float U:V.UV) assert(U>=0.f && U<=1.f);
            assert(std::abs(Length(Normal(V))-1.)<.02);
        }
        std::cout<<"[PASS] Namsan lamp samples "<<Shaft<<" / "<<Drum<<" / "<<Mast<<std::endl;
        assert(Shaft>(Distant?160u:5000u) && Drum>1000 && Mast>1000);
        assert(Extremes==63);
        if (!Distant)
        {
            assert(Seams.size()>(Compact?300u:800u));
            for (const auto& Pair:Seams) assert(Pair.second==2 || Pair.second==4);
        }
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
        std::cout<<"[PASS] Namsan steel "<<Model.Beams<<" members, ";
        if (Distant) std::cout<<"original windows and shaft, ";
        else std::cout<<Model.Bays<<" window bays, "<<Model.Walls<<" lifts, ";
        std::cout<<Model.Indices/3<<" triangles and original bounds\n";
    };
    Check(Detail::Sculpted);
    Check(Detail::Compact);
    Check(Detail::Distant);
    for (Id I=0;I<Input.Vertices;++I) std::memset(Raw.data()+16+I*sizeof(Point)+6*sizeof(float),0,2*sizeof(float));
    Tower Fallback;
    assert(!Fallback.Form(Input,Paint));
}
