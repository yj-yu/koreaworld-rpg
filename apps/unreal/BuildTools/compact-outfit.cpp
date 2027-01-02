#include "../Source/KOOPWorld/Public/KoopCompactOutfit.h"
#include "../Source/KOOPWorld/Public/KoopPoseWindow.h"
#include "../Source/KOOPWorld/Public/KoopExpression.h"
#include "../Source/KOOPWorld/Public/KoopPalette.h"
#include "../Source/KOOPWorld/Public/KoopLayers.h"
#include <cassert>
#include <chrono>
#include <fstream>
#include <iostream>
#include <iterator>
#include <memory>

using namespace KoopOutfit;
using Bytes=std::vector<Byte>;
static Bytes Load(const char* Name)
{
    std::ifstream In(Name,std::ios::binary);
    assert(In);
    return Bytes(std::istreambuf_iterator<char>(In),std::istreambuf_iterator<char>());
}

static void ExerciseRows(const Bytes& Packed,const Bytes& Full,const Bytes& Face,const Bytes& Palette)
{
    const auto H=Read<Header>(Packed.data());
    const auto Stride=sizeof(Basis)+sizeof(Vertex)*H.Body;
    const auto Start=Full.size()-Poses*Stride;
    const auto Row=[&](U32 I){ return Full.data()+Start+I*Stride; };
    const auto Same=[&](const Vertex* Points,U32 I)
    {
        assert(Points && !std::memcmp(Points,Row(I)+sizeof(Basis),H.Body*sizeof(Vertex)));
    };
    const auto Check=[&](const RowSample& S,RowRequest R)
    {
        Same(S.A,R.A); Same(S.B,R.B);
        if (R.C<Poses) { Same(S.C,R.C); Same(S.D,R.D); }
        else assert(!S.C && !S.D);
    };
    View Surface;
    const RowRequest First{0,1,16,17};
    auto Pages=std::make_shared<PoseWindow>();
    assert(PoseWindow::Fits(H,Packed.size(),U32(Full.size())));
    assert(!PoseWindow::Fits(H,Full.size(),U32(Full.size())));
    const auto Begin=std::chrono::steady_clock::now();
    assert(Pages->Open(Packed.data(),Packed.size(),31,4,Surface,First));
    const auto End=std::chrono::steady_clock::now();
    const auto BytesNeeded=Packed.size()+Pages->Bytes();
    assert(Pages->Expanded()==Full.size() && BytesNeeded<Full.size());
    assert(Surface.Revision()==4 && Surface.Vertices(false)==H.Body);
    KoopExpression::View Curves;
    KoopPalette::View Tint;
    assert(Curves.Open(Face.data(),Face.size(),Surface,31));
    assert(Tint.Open(Palette.data(),Palette.size(),Surface,31));
    for (U32 I=0;I<H.Rigid;++I)
    {
        const auto V=Surface.Point(true,0,I);
        assert(!std::memcmp(&V,Row(0)-(H.Rigid-I)*sizeof(Vertex),sizeof(Vertex)));
    }
    Same(Pages->Neutral(),16);
    const auto Warm=Pages->Sample(First);
    assert(!Warm.Missing);
    Check(Warm,First);
    // A worker is still queued when its predicted row becomes current.
    // Do not wait or let a late result replace either side of the blend.
    const RowRequest Turn{5,6,21,22},Late{6,7,22,23};
    Check(Pages->Sample(Turn),Turn);
    assert(Pages->Predict(Turn) && !Pages->Predict(Turn));
    const auto Local=Pages->Sample(Late);
    assert(Local.Missing);
    Pages->Run();
    Check(Local,Late);
    assert(!Pages->Sample(Late).Missing);
    U32 Predicted=0;
    for (U32 I=0;I<Poses;++I)
    {
        const auto B=Pages->Transform(I);
        assert(!std::memcmp(&B,Row(I),sizeof(B)));
        const RowRequest R{I,(I+1)%Poses,(I+17)%Poses,(I+18)%Poses};
        const auto Sample=Pages->Sample(R);
        if (Pages->Predict(R)) { ++Predicted; Pages->Run(); }
        Check(Sample,R);
        const auto Again=Pages->Sample(R);
        assert(!Again.Missing);
        Check(Again,R);
        const RowRequest SameRow{I,I,I,I};
        const auto Repeat=Pages->Sample(SameRow);
        assert(!Repeat.Missing && Repeat.A==Repeat.B && Repeat.B==Repeat.C && Repeat.C==Repeat.D);
    }
    assert(Predicted && Pages->Bytes()+Packed.size()==BytesNeeded);
    assert(!Pages->Sample({Poses,0}).A && !Pages->Predict({0,1,2,Poses}));
    const RowRequest Depart{9,10};
    Check(Pages->Sample(Depart),Depart);
    assert(Pages->Predict(Depart));
    std::weak_ptr<PoseWindow> Weak=Pages;
    Pages.reset();
    assert(!Weak.lock());
    std::cout<<"[PASS] Six cached poses and all transitions match. Active bytes "<<BytesNeeded
             <<" of "<<Full.size()<<". Initial validation "
             <<std::chrono::duration<double,std::milli>(End-Begin).count()<<" ms.\n";

    // The last row is not part of the first sample. Finite but excessive
    // translations in that row must still reject the entire outfit.
    Bytes Bad=Packed;
    const U32 Joints=Read<U32>(Bad.data()+Start);
    const float Shift[4]={0,0,0,8};
    for (U32 I=0;I<Joints;++I)
        std::memcpy(Bad.data()+Bad.size()-(I+1)*48,Shift,sizeof(Shift));
    Compact Structural;
    assert(Structural.Open(Bad.data(),Bad.size(),31,4));
    PoseWindow Invalid;
    assert(!Invalid.Open(Bad.data(),Bad.size(),31,4,Surface,First));
    assert(!Invalid.Sample(First).A && !Invalid.Predict(First) && !Surface.Revision());
    for (auto Offset:{sizeof(Header)+(H.Body+H.Rigid)*sizeof(Dye),Start-sizeof(Vertex)})
    {
        Bad=Packed;
        std::memset(Bad.data()+Offset,255,4);
        PoseWindow Broken;
        assert(!Broken.Open(Bad.data(),Bad.size(),31,4,Surface,First));
    }
}

int main()
{
    using Clock=std::chrono::steady_clock;
    assert(!(KoopLayers::SupportedExt(true,true,true)&KoopLayers::CompactData));
    assert(!(KoopLayers::SupportedExt(true,false,true,true)&KoopLayers::CompactData));
    assert(KoopLayers::SupportedExt(true,true,false,true)&KoopLayers::CompactData);
    const auto Plain=Load("plain.kwo"),Packed=Load("compact.kwo");
    const auto Face=Load("face.kwe"),Palette=Load("paint.kwp");
    const auto H=Read<Header>(Packed.data());
    const auto Required=Compact::Capacity(H,Packed.size(),31,4);
    assert(Required==Plain.size() && Plain.size()>Packed.size());
    assert(!Compact::Capacity(H,Packed.size(),32,4));
    assert(!Compact::Capacity(H,Packed.size(),31,7));
    assert(!Compact::Capacity(H,64,31,4));
    const auto Start=Clock::now();
    Bytes Output;
    Output.reserve(Required);
    Output.assign(Packed.begin(),Packed.end());
    std::size_t Work;
    {
        Compact Skin;
        assert(Skin.Open(Output.data(),Output.size(),31,4));
        Work=Skin.Scratch();
        assert(Work<=Face.size()+Palette.size() && Work+Required<=MaximumBytes);
        assert(!Skin.Expand(Output.data(),Output.size()));
        auto* Data=Output.data();
        Output.resize(Required);
        assert(Data==Output.data());
        assert(Skin.Expand(Output.data(),Output.size()));
    }
    const auto End=Clock::now();
    View Mesh;
    assert(!Mesh.Open(Packed.data(),Packed.size(),31,4));
    assert(Mesh.Open(Output.data(),Output.size(),31,4));
    // All 48 poses, indices, head geometry, directions and colours.
    assert(Output==Plain);
    ExerciseRows(Packed,Plain,Face,Palette);
    KoopExpression::View Curves;
    KoopPalette::View Dyes;
    assert(Curves.Open(Face.data(),Face.size(),Mesh,31));
    assert(Dyes.Open(Palette.data(),Palette.size(),Mesh,31));
    assert(!Curves.Open(Face.data(),Face.size(),Mesh,32));
    assert(!Dyes.Open(Palette.data(),Palette.size()-1,Mesh,31));

    const auto At=32+4*(H.Body+H.Rigid+H.BodyIndices+H.RigidIndices)+24*H.Rigid;
    const auto Rest=At+4,Rows=Rest+32*H.Body;
    for (const U32 Offset:{0u,4u,8u,12u,16u,20u,24u,28u,At,Rest,Rest+12,Rest+24,Rest+28,Rows,Rows+48})
    {
        auto Bad=Packed;
        std::memset(Bad.data()+Offset,255,4);
        Compact Skin;
        assert(!Skin.Open(Bad.data(),Bad.size(),31,4));
        assert(!Skin.Expand(Output.data(),Output.size()));
    }
    Compact Skin;
    assert(!Skin.Open(Packed.data(),Packed.size()-1,31,4));
    assert(!Skin.Open(Plain.data(),Plain.size(),31,4));
    std::cout<<"[PASS] Exact reconstruction of "<<H.Body<<" body points x 48 and "<<H.Rigid
             <<" head points. Scratch "<<Work<<" bytes. Decode "
             <<std::chrono::duration<double,std::milli>(End-Start).count()<<" ms.\n";
}
