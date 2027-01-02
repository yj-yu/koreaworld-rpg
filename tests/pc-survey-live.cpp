// An offline reader for the one-shot survey. No game or C++ engine runtime.
// Accept stop plates only with a fitted street layout. The staging reader
// separately verifies the two named scene resources for each plate.
#include "../apps/unreal/Source/KOOPWorld/Public/KoopLayers.h"
#include "../apps/unreal/Source/KOOPWorld/Public/KoopCloseup.h"
#include "../apps/unreal/Source/KOOPWorld/Public/KoopWalks.h"
#include "../apps/unreal/Source/KOOPWorld/Public/KoopCompactOutfit.h"
#include "../apps/unreal/Source/KOOPWorld/Public/KoopPalette.h"
#include <cstdio>
#include <fstream>
#include <iterator>
#include <string>
#include <vector>
#ifdef _WIN32
#include <fcntl.h>
#include <io.h>
#endif

// An optional, already staged folder lets the same reader verify NAR1
// against its actual KWO1, KWE1 and KWP1. The wire contains no paths.
static bool Fittings(const KoopLayers::Frame& Frame,const std::string& Folder)
{
    using namespace KoopLayers;
    auto Read=[](const std::string& Name)
    {
        std::ifstream In(Name,std::ios::binary);
        return std::vector<Byte>(std::istreambuf_iterator<char>(In),std::istreambuf_iterator<char>());
    };
    const auto Session=Frame.Base.State.Session;
    if (Frame.WalkCount)
    {
        const auto Data=Read(Folder+"/Citizens.kgc"),Walks=Read(Folder+"/Walks.kgw");
        KoopCrowd::Collection Collection;
        KoopCrowd::WalkTable Table;
        if (!Collection.Open(Data.data(),Data.size(),Session) ||
            !Table.Open(Collection,Walks.data(),Walks.size())) return false;
    }
    U32 Checked=0;
    for (U32 I=0;I<Frame.Count;++I)
    {
        const auto G=Frame.At(I);
        const auto* Fit=Frame.Closeup(G.Index);
        if (!Fit) continue;
        const auto A=Frame.Base.At(G.Index);
        U32 Length,Row;
        KoopCrowd::Closeup Look;
        if (!Split(A.Model,Length,Row) || !Look.Set(Row,G,Frame.AtFace(I),A.Id)) return false;
        const auto Root=Folder+"/Close"+std::to_string(Fit->Slot)+"/";
        auto Body=Read(Root+"Outfit.kwo");
        if (KoopLive::Setup(Body.data(),Body.size(),"KWC1"))
        {
            KoopOutfit::Compact Skin;
            if (!Skin.Open(Body.data(),Body.size(),Session,Fit->Revision)) return false;
            Body.resize(Skin.Expanded());
            if (!Skin.Expand(Body.data(),Body.size())) return false;
        }
        const auto FaceBytes=Read(Root+"Expression.kwe"),Ink=Read(Root+"Palette.kwp");
        KoopOutfit::View Outfit;
        KoopExpression::View Curves;
        KoopPalette::View Dyes;
        if (!Outfit.Open(Body.data(),Body.size(),Session,Fit->Revision) ||
            !Curves.Open(FaceBytes.data(),FaceBytes.size(),Outfit,Session) ||
            !Dyes.Open(Ink.data(),Ink.size(),Outfit,Session)) return false;
        ++Checked;
    }
    return Checked==Frame.Fitted;
}

int main(int Argc,char** Argv)
{
#ifdef _WIN32
    _setmode(_fileno(stdin),_O_BINARY);
    _setmode(_fileno(stdout),_O_BINARY);
#endif
    using namespace KoopLayers;
    std::vector<Byte> Bytes;
    for (int Ch; (Ch=std::getchar())!=EOF; )
    {
        if (Bytes.size()>=8*1024*1024) return 1;
        Bytes.push_back(Byte(Ch));
    }
    Frame View;
    if (!View.Open(Bytes.data(),Bytes.size()) || View.Base.State.Mode!=1) return 2;
    if (Argc==2 && !Fittings(View,Argv[1])) return 4;
    const auto& F=View.Base.State;
    if (!std::memcmp(Bytes.data(),"KWF4",4))
    {
        // Private offline survey. Never combine the live KXA1 and KXB1 words.
        const U32 Mask=(Supported(true,true)&(LightSchedules|DistrictData|LandmarkData|StreetData|
            WeatherData|SceneData|MotionData|FaceData|NearbyData)) | SupportedExt(true,true,true,true);
        std::fwrite("KXA1",1,4,stdout);
        std::fwrite(&F.Session,4,1,stdout);
        std::fwrite(&Mask,4,1,stdout);
    }
    else
    {
        U32 Cars=0, People=0;
        for (U32 I=0; I<F.Count; ++I)
        {
            if (View.Base.At(I).Type==2) ++Cars;
            else ++People;
        }
        std::printf("%u %u %u %u\n",Cars,People,View.Fixtures.Count,View.LandmarkPhase);
    }
    return std::ferror(stdout) ? 3 : 0;
}
