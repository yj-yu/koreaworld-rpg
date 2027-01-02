#include "../Source/KOOPWorldEditor/KoopLanternMould.h"
#include "../Source/KOOPWorldEditor/KoopYardMould.h"
#include "../Source/KOOPWorld/Public/KoopCanopy.h"
#include <cassert>
#include <fstream>
#include <iostream>
#include <iterator>

using namespace KoopPaper;
static void Faces(const Mesh& M)
{
    assert(M.Vertices && M.Indices && M.Indices%3==0);
    for (const auto& P:M.Points)
    {
        const float Length=P.N[0]*P.N[0]+P.N[1]*P.N[1]+P.N[2]*P.N[2];
        assert(std::abs(Length-1.f)<.001f);
    }
    for (IndexType T=0;T<M.Indices;T+=3)
    {
        const auto A=M.At(M.Index(T)),B=M.At(M.Index(T+1)),C=M.At(M.Index(T+2));
        double D[3],E[3];
        for (int I=0;I<3;++I)
        {
            D[I]=B.P[I]-A.P[I];
            E[I]=C.P[I]-A.P[I];
        }
        double Dot=0.;
        for (int I=0;I<3;++I)
        {
            int J=(I+1)%3,K=(I+2)%3;
            Dot+=(D[J]*E[K]-D[K]*E[J])*(A.N[I]+B.N[I]+C.N[I]);
        }
        assert(Dot<-.000001);
    }
}

static std::vector<unsigned char> Read(const char* File)
{
    std::ifstream Input(File,std::ios::binary);
    return {std::istreambuf_iterator<char>(Input),{}};
}

static void Canopy(const Layout& Pattern)
{
    using KoopCanopy::Cell;
    std::vector<Cell> Cells;
    // Use the real two atlas rectangles with a synthetic BGRA sheet.
    // Bright neighbours would contaminate a read at the wrong V or UV.
    std::vector<std::uint8_t> Atlas(64*64*4,255);
    for (int Y=32;Y<48;++Y) for (int X=0;X<32;++X)
    {
        const int J=4*(X+Y*64);
        Atlas[J]=X<16 ? 0 : 128;
        Atlas[J+1]=X<16 ? 128 : 0;
    }
    KoopTexture::View Image;
    Image.Width=Image.Height=64;
    Image.Pixels=Atlas.data();
    const auto Ivory=Ink(Image,Pattern.Styles[0]),Pink=Ink(Image,Pattern.Styles[1]);
    assert(Ivory.R>.99999 && Pink.R>.99999 && Ivory.B==0. && Pink.G==0.);
    assert(std::abs(Ivory.G-.21586)<.00001 && Pink.B==Ivory.G);
    Image.Mode=1;
    assert(Ink(Image,Pattern.Styles[0]).R==0.);
    assert(Ink({},Pattern.Styles[1]).B==0.);
    double Total=0.,Tint=0.;
    for (int I=0;I<2;++I)
    {
        const auto& Form=Pattern.Styles[I];
        for (const auto& P:Form.Instances)
        {
            assert(KoopCanopy::Add(Cells,P.X,P.Y,P.Z,Form.Radius*P.Scale,I==1));
            Total+=P.Scale*P.Scale;
            if (I) Tint+=P.Scale*P.Scale;
        }
    }
    assert(!KoopCanopy::Add(Cells,0.,0.,0.,0.,true));
    assert(!KoopCanopy::Add(Cells,50001.,0.,0.,20.,true));
    assert(!KoopCanopy::Add(Cells,0.,NAN,0.,20.,false));
    int Peak=0,Checks=0;
    assert(!Cells.empty() && Cells.size()<64);
    for (const auto& C:Cells)
    {
        assert(std::abs(C.X-C.I*KoopCanopy::Step)<=KoopCanopy::Step*.5);
        assert(std::abs(C.Y-C.J*KoopCanopy::Step)<=KoopCanopy::Step*.5);
        assert(C.Pink>=0. && C.Pink<=1. && C.Candela()>0. && C.Candela()<169.);
        assert(Cell::Weight(C.I,C.J,C.Z,C.X,C.Y,C.Z-400.)==1.);
        assert(Cell::Weight(C.I,C.J,C.Z,C.X,C.Y,C.Z+1500.)==0.);
        Total-=C.Area;
        Tint-=C.Pink*C.Area;
    }
    assert(std::abs(Total)<.00001 && std::abs(Tint)<.00001);
    for (int Y=-12500;Y<=7000;Y+=50) for (int X=-9000;X<=7000;X+=50)
    {
        int Mask=0,Count=0;
        for (const auto& C:Cells)
        {
            const int Slot=Cell::Slot(C.I,C.J);
            assert(Slot>=0 && Slot<KoopCanopy::Limit);
            const double A=Cell::Weight(C.I,C.J,C.Z,X,Y,C.Z-240.);
            const double B=Cell::Weight(C.I,C.J,C.Z,X+1.,Y,C.Z-240.);
            assert(A>=0. && A<=1. && std::abs(B-A)<.003);
            if (A>0.)
            {
                assert(!(Mask & (1<<Slot)));
                Mask|=1<<Slot;
                ++Count;
            }
        }
        Peak=std::max(Peak,Count);
        ++Checks;
    }
    assert(Peak>1 && Peak<=KoopCanopy::Limit);
    std::cout<<"Canopy "<<Cells.size()<<" zones, "<<Peak<<" simultaneous, "<<Checks<<" positions\n";
}

static void Implements()
{
    IndexType NearFaces=0,MidFaces=0,FarFaces=0;
    for (int Slot:{1,2,4})
    {
        const auto Bytes=Read(Slot==1 ? "yard-bell-log.kwm" : Slot==2 ? "yard-bell-ladle.kwm" : "yard-bell-chime.kwm");
        View V;
        KoopTurning::Plan P;
        assert(V.Open(Bytes.data(),Bytes.size()));
        for (int Other:{0,1,2,3,4,5,6}) if (Other!=Slot) assert(!P.Read(V,Other));
        assert(P.Read(V,Slot) && P.Slot==Slot);
        const auto Close=KoopTurning::Mould(P,0),Middle=KoopTurning::Mould(P,1);
        assert(Close.Indices>Middle.Indices && Middle.Indices>V.Indices);
        NearFaces+=Close.Indices/3;
        MidFaces+=Middle.Indices/3;
        FarFaces+=V.Indices/3;
        // Check the six extremes, in cm, without recentering the asset.
        // In particular the two anchors and the wind plate must still fit.
        for (const auto* Size:{&Close,&Middle})
        {
            Faces(*Size);
            int Finishes=0;
            for (const auto& Pos:Size->Points)
            {
                assert(std::isfinite(Pos.UV[0]) && std::isfinite(Pos.UV[1]));
                assert(Pos.Tags[0]>=0.f && Pos.Tags[0]<.4f && Pos.Tags[1]>=1.f && Pos.Tags[1]<=6.f);
                Finishes|=1<<int(Pos.Tags[1]);
                for (float C:Pos.Colour) assert(C>=0.f && C<=1.f);
            }
            assert(Finishes==(Slot==1 ? 30 : Slot==2 ? 38 : 112));
            for (int D=0;D<3;++D) for (float Sign:{-1.f,1.f})
            {
                float A=-500.f,B=A;
                for (IndexType J=0;J<V.Vertices;++J) A=std::max(A,V.At(J).P[D]*Sign);
                for (const auto& Pos:Size->Points) B=std::max(B,Pos.P[D]*Sign);
                assert(std::abs(A-B)<.25f);
            }
        }
        // A fresh UV, a shifted rim, a moved cap or a different index
        // order invalidates just this mould. Keep the original in full.
        for (auto Index:{6u,14u*8u,14u*(Slot==1 ? 20u : 36u)+2u,14u*V.Vertices})
        {
            auto Broken=Bytes;
            if (Index==14*V.Vertices) Broken[16+Index*4]^=1;
            else
            {
                float X;
                std::memcpy(&X,&Broken[16+Index*4],4);
                X+=.75f;
                std::memcpy(&Broken[16+Index*4],&X,4);
            }
            View Bad;
            assert(Bad.Open(Broken.data(),Broken.size()) && !P.Read(Bad,Slot));
        }
    }
    assert(NearFaces<=40000 && MidFaces<=3200 && FarFaces==198);
    KoopTexture::View Paint;
    std::uint8_t Cells[16]={0,1,2,3,4,5,6,7,255,255,255,255,12,13,14,15};
    Paint.Width=Paint.Height=2;
    Paint.Pixels=Cells;
    assert(!KoopTurning::Neutral(Paint,false));
    Paint.WrapS=Paint.WrapT=1;
    assert(KoopTurning::Neutral(Paint,false) && !KoopTurning::Neutral(Paint,true));
    Cells[8]=Cells[9]=Cells[10]=0;
    assert(!KoopTurning::Neutral(Paint,false) && KoopTurning::Neutral(Paint,true));
    Cells[11]=0;
    assert(!KoopTurning::Neutral(Paint,true));
    std::cout<<"Temple implements "<<NearFaces<<" / "<<MidFaces<<" / "<<FarFaces<<" triangles\n";
}

int main()
{
    Implements();
    View V;
    Layout L;
    const auto Glow=Read("place-bongeunsa-yard-glow.kwm");
    assert(V.Open(Glow.data(),Glow.size()) && L.Read(V));
    Canopy(L);
    assert(L.Count>100 && L.Styles[0].Instances.size()>L.Styles[1].Instances.size());
    assert(!L.Styles[1].Instances.empty() && L.Rest.Indices+60*L.Count==V.Indices);
    const auto Total=L.Count;
    // Replace only complete lanterns. Undo the fit at the coarsest
    // level and compare each source corner in world space.
    IndexType Kept=0,Next[]={0,0};
    double Worst=0.;
    for (IndexType T=0;T<V.Indices;)
    {
        Pattern Test[2];
        if (!Identify(V,T,Test))
        {
            for (int I=0;I<3;++I)
            {
                const auto A=L.Rest.At(L.Rest.Index(Kept++)),B=V.At(V.Index(T++));
                assert(!std::memcmp(&A,&B,sizeof(A)));
            }
            continue;
        }
        const int Cell=Test[0].Instances.empty() ? 1 : 0;
        const auto& Form=L.Styles[Cell];
        const auto& P=Form.Instances[Next[Cell]++];
        const auto Far=Mould(Form,2);
        assert(Far.Indices==60);
        for (IndexType J=0;J<60;++J)
        {
            const auto Source=V.At(V.Index(T++));
            auto Fitted=Far.At(Far.Index(J));
            P.Place(Fitted);
            double Square=0.;
            for (int D=0;D<3;++D) Square+=std::pow(Fitted.P[D]-Source.P[D],2);
            Worst=std::max(Worst,std::sqrt(Square));
            for (int D=0;D<2;++D) assert(std::abs(Source.UV[D]-Fitted.UV[D])<1.e-5f);
        }
    }
    assert(Worst<.1 && Next[0]+Next[1]==Total && Kept==L.Rest.Indices);
    for (const auto& Form:L.Styles)
    {
        auto High=Mould(Form,0),Mid=Mould(Form,1),Far=Mould(Form,2);
        assert(High.Indices>Mid.Indices && Mid.Indices>Far.Indices);
        assert(High.Indices<=3200*3 && Mid.Indices<=256*3);
        Faces(High); Faces(Mid); Faces(Far);
        for (const auto& P:High.Points)
        {
            assert(P.UV[0]>=Form.U0-.0001 && P.UV[0]<=Form.U1+.0001);
            assert(P.UV[1]>=Form.V0-.0001 && P.UV[1]<=Form.V1+.0001);
            assert(P.Tags[0]>=0.f && P.Tags[0]<=1.f);
            assert(P.Tags[1]>=1.f && P.Tags[1]<=2.f);
            assert(P.P[2]<=Form.Up+.0001 && P.P[2]>=-Form.Down-.0001);
            assert(std::hypot(P.P[0],P.P[1])<=Pattern::Radius+.0001);
        }
    }
    for (const auto& P:L.Rest.Points) assert(!P.Tags[0] && !P.Tags[1]);
    const auto Lamp=Read("yard-bell-lamp.kwm");
    assert(V.Open(Lamp.data(),Lamp.size()) && L.Read(V) && L.Count==1 && L.Rest.Indices==6);
    for (unsigned J=0;J<3;++J) Faces(Wish(L,J));
    for (const auto* File:{"yard-bell-chime.kwm","yard-unpainted.kwm"})
    {
        const auto Other=Read(File);
        assert(V.Open(Other.data(),Other.size()) && !L.Read(V));
    }
    // Same atlas and vertex count, broken seam or different winding.
    auto Bad=Lamp;
    Bad[16+6*sizeof(float)+3]^=1;
    assert(V.Open(Bad.data(),Bad.size()) && !L.Read(V));
    Bad=Lamp;
    Bad[16+28*sizeof(Vertex)]=1;
    assert(V.Open(Bad.data(),Bad.size()) && !L.Read(V));
    std::cout<<"Temple paper "<<Total<<" lanterns, "<<Kept/3<<" original faces, worst fit "<<10*Worst<<" mm\n";
}
