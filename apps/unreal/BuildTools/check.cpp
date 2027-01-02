// Standalone smoke test for the actual C++ reader used by the Unreal commandlet.
#include "../Source/KOOPWorld/Public/KoopMesh.h"
#include "../Source/KOOPWorldEditor/KwtReader.h"
#include "../Source/KOOPWorldEditor/KoopSurveyGrain.h"
#include "../Source/KOOPWorldEditor/KoopBakeMemory.h"
#include "../Source/KOOPWorldEditor/KoopLettering.h"
#include "../Source/KOOPWorldEditor/KoopChannelLetters.h"
#include "../Source/KOOPWorldEditor/KoopSupportMould.h"
#include "../Source/KOOPWorldEditor/KoopFieldFinish.h"
#include <stdexcept>
#include "../Source/KOOPWorld/KoopDetail.h"
#include "../Source/KOOPWorld/Public/KoopArc.h"
#include <algorithm>
#include <fstream>
#include <iostream>
#include <iterator>
#include <string>
#include <utility>
#include <vector>
#ifdef _WIN32
#include <cstdio>
#include <fcntl.h>
#include <io.h>
#endif

static bool CheckSurveyGrain()
{
    // The first member spans 2 m along U, the second 3 m along V.
    // Both use 1/8 of the same atlas. An unpainted face stays flat.
    struct Patch
    {
        std::uint32_t Vertices=12,Indices=18;
        std::uint32_t Index(std::uint32_t I) const
        {
            constexpr unsigned T[]={0,1,2,2,1,3};
            return I/6*4+T[I%6];
        }
        KoopGeometry::Vertex At(std::uint32_t I) const
        {
            KoopGeometry::Vertex V{};
            const float U=float(I%2),W=float(I/2%2);
            V.P[0]=(I<4 ? 200.f : 15.f)*U+20000.f;
            V.P[1]=(I<4 ? 25.f : 300.f)*W-11000.f;
            V.UV[0]=I<8 ? .25f*U-.5f : 0.f;
            V.UV[1]=I<8 ? .5f*W+.25f : 0.f;
            return V;
        }
    };
    Patch P;
    KoopSurveyGrain::Table Fit;
    if (!Fit.Fit(P) || Fit.Fit(P) || Fit.Islands!=2 || Fit.Rotated!=1 ||
        Fit.Chart.size()!=12) return false;
    const auto& C=Fit.Chart;
    for (unsigned I=0;I<4;++I)
        if (C[I].U>=0 || C[4+I].U<=0 || C[8+I].U!=0 || C[8+I].V!=0) return false;
    // Splitting the edge for a normal preserves the grain phase. A UV
    // seam or a single shared corner (as in Patch) starts a new frame.
    struct FaceSplit:Patch
    {
        FaceSplit() { Vertices=6; Indices=6; }
        bool Seam=false;
        std::uint32_t Index(std::uint32_t I) const { return I; }
        KoopGeometry::Vertex At(std::uint32_t I) const
        {
            auto V=Patch::At(Patch::Index(I));
            V.N[2]=I<3 ? 1.f : -1.f;
            if (Seam && I>=3) V.UV[0]+=1.f;
            return V;
        }
    };
    FaceSplit Split;
    KoopSurveyGrain::Table Continuous,Separate;
    if (!Continuous.Fit(Split) || Continuous.Islands!=1 ||
        Continuous.Chart[2].U!=Continuous.Chart[3].U || Continuous.Chart[1].V!=Continuous.Chart[4].V) return false;
    Split.Seam=true;
    if (!Separate.Fit(Split) || Separate.Islands!=2) return false;
    P.Vertices=11;
    return std::abs(C[0].U-C[3].U-2.f)<.00001f && std::abs(C[2].V-C[0].V-.25f)<.00001f &&
        std::abs(C[5].U-C[4].U-.15f)<.00001f && std::abs(C[7].V-C[4].V-3.f)<.00001f &&
        !KoopSurveyGrain::Table{}.Fit(P);
}

static bool CheckBakeWindow()
{
    using namespace KoopBakeMemory;
    Window W;
    W.Begin(8*1024*MiB,2048*MiB);
    if (W.Target!=384*MiB || W.Due(2048*MiB,0)) return false;
    // Keep cache hits cheap. Falling RSS must not wrap an unsigned delta.
    for (int I=1;I<=128;++I)
        if (W.Sample()!=(I%32==0) || W.Due(2020*MiB,800*MiB)) return false;
    if (!W.Due(2180*MiB,768*MiB) || W.Due(2180*MiB,2048*MiB)) return false;
    W.Begin(16*1024*MiB,2048*MiB);
    if (W.Target!=512*MiB) return false;
    // Actual Jeongjeon pitched roof with its eave ends. A single heavy
    // part must not wait for the 32nd poll.
    W.Level(2188195,3*4223856);
    if (!W.Sample() || W.Total!=12ULL*2188195+44ULL*3*4223856 ||
        !W.Due(2050*MiB,2048*MiB)) return false;
    W.Resume(2030*MiB);
    if (W.Pending || !W.Total || W.Sample() || W.Due(2030*MiB,768*MiB) || W.Collections!=1) return false;
    W.Begin(64*1024*MiB,256*MiB);
    if (W.Target!=1024*MiB || W.Total || W.Collections || !W.Due(1280*MiB,4096*MiB)) return false;
    W.Level(170000000,500000000);
    return W.Total==24040000000ULL && W.Sample();
}

// Keep both baked sheets deterministic. Wrapped edges must have the
// same range of slopes as the interior, with no tilt in the last mip.
bool CheckGround()
{
    using namespace KoopFieldFinish;
    for (const auto Kind:{Surface::Blades,Surface::Clay})
    {
        const int N=Edge(Kind);
        std::vector<std::uint8_t> Sheet(Bytes(Kind)),Copy(Sheet);
        if (Paint(Kind,nullptr,Sheet.size()) || Paint(Kind,Sheet.data(),Sheet.size()-1) ||
            !Paint(Kind,Sheet.data(),Sheet.size()) || !Paint(Kind,Copy.data(),Copy.size()) || Copy!=Sheet) return false;
        for (int C=0; C<4; ++C)
        {
            auto Read=[&](int X,int Y) { return int(Sheet[4*(Y*N+X)+C]); };
            double Total=0.,Step=0.,EdgeStep=0.;
            for (int Y=0; Y<N; ++Y) for (int X=0; X<N; ++X)
            {
                const int Sample=Read(X,Y);
                Total+=Sample;
                const int H=std::abs(Sample-Read((X+1)%N,Y));
                const int V=std::abs(Sample-Read(X,(Y+1)%N));
                Step+=H+V;
                if (X+1==N) EdgeStep+=H;
                if (Y+1==N) EdgeStep+=V;
            }
            if (Step<8.*N*N || EdgeStep*N<.65*Step || EdgeStep*N>1.5*Step) return false;
            if ((C==1 || C==2) && std::abs(Total/(N*N)-127.5)>1.) return false;
        }
    }
    return true;
}

bool CheckRipples()
{
    struct Vec { double X, Y, W; };
    const Vec Hits[] = {{0,0,0}, {-300,500,.25}, {-400,550,.5}, {-480,600,.74}, {-530,650,1.}};
    Vec Slots[KoopArc::RippleSlots]{};
    for (const double Flight : {.2, .5, .6, 1.2, 1.9, .8, -1.})
    {
        KoopArc::Ripples(Hits, 5, Flight, [&](int I, double East, double South, double Age) {
            Slots[I] = {East, South, Age};
        });
        int N = 0;
        for (int I = 4; I > 0; --I)
        {
            const double Age = Flight - Hits[I].W;
            if (Age <= 0 || Age >= KoopArc::RippleLifetime) continue;
            const Vec V = Slots[N++];
            if (std::abs(V.X-Hits[I].Y/100.) > .00001 || std::abs(V.Y+Hits[I].X/100.) > .00001 ||
                std::abs(V.W-Age) > .00001) return false;
        }
        for (; N < KoopArc::RippleSlots; ++N)
            if (Slots[N].X || Slots[N].Y || Slots[N].W) return false;
    }
    return true;
}

// Replay a moving camera and three different completeness levels. Model
// independent UE arrays with swap removal and compare against a full rebuild.
bool CheckMigration(bool Forest = false)
{
    constexpr int N = 633;
    std::vector<KoopDetail::Entry> Entries(N);
    std::vector<int> Owner[3], Rendered[3];
    for (auto& V : Owner) V.resize(N);
    int Count[3]{}, Changes = 0;
    for (int Frame = 0; Frame < 1000; ++Frame)
    {
        const double Eye = (Frame % 120) * 910.;
        for (int Row = 0; Row < N; ++Row)
        {
            const auto Old = Entries[Row];
            const double D = std::abs(Eye - (Row * 479 % 100000));
            const auto Tier = Forest ? KoopDetail::Tree(D*D, 300. + 70.*(Row%15), 930., Old.Tier) :
                KoopDetail::Select(D,
                Old.Tier, Frame % 240 < 185, Frame % 320 < 230);
            const auto Edit = KoopDetail::Reassign(Row, Tier, Entries, Owner, Count);
            if (Old.Slot >= 0 && Tier == Old.Tier)
            {
                if (Edit.Removed >= 0 || Edit.Added >= 0) return false;
                continue;
            }
            if (Old.Slot >= 0)
            {
                auto& Source = Rendered[Old.Tier];
                if (Old.Slot != Edit.Removed || Source.at(Edit.Removed) != Row) return false;
                Source[Edit.Removed] = Source.back();
                Source.pop_back();
            }
            if ((int)Rendered[Tier].size() != Edit.Added) return false;
            Rendered[Tier].push_back(Row);
            ++Changes;
        }
        if (Count[0] + Count[1] + Count[2] != N) return false;
        for (int I = 0; I < N; ++I)
        {
            const auto& E = Entries[I];
            if (Rendered[E.Tier].at(E.Slot) != I || Owner[E.Tier][E.Slot] != I) return false;
        }
    }
    std::cout << "LOD: " << Changes << " placements added over " << (1000*N) << " distance checks.\n";
    return Changes > N && Changes < N*100;
}

// A sheet that is seen from both sides holds each face twice, the same three corners in
// opposite order, and both copies share one normal. One of the two always turns away from
// it, so the pair says nothing about a mirrored model. Marks every face that has such a twin.
std::vector<bool> TwoSided(const KoopGeometry::View& M)
{
    const auto Mix = [](std::uint64_t H) { H ^= H >> 33; H *= 0xff51afd7ed558ccdull; H ^= H >> 33; return H; };
    std::vector<std::uint64_t> Corner(M.Vertices);
    for (std::uint32_t V = 0; V < M.Vertices; ++V)
    {
        std::uint32_t Bits[3];
        const auto Point = M.At(V);
        std::memcpy(Bits, Point.P, sizeof Bits);
        Corner[V] = Mix(Mix(Mix(Bits[0] + 1ull) ^ Bits[1]) ^ Bits[2]);
    }
    struct Side { std::uint64_t Key; std::uint32_t Face; bool Odd; };
    const std::uint32_t Count = M.Indices / 3;
    std::vector<Side> Sides;
    Sides.reserve(Count);
    for (std::uint32_t F = 0; F < Count; ++F)
    {
        std::uint64_t K[3];
        for (unsigned I=0;I<3;++I)
        {
            const auto At=M.Index(3*F+I);
            if (At>=M.Vertices) throw std::out_of_range("invalid face index");
            K[I]=Corner[At];
        }
        if (K[0] == K[1] || K[1] == K[2] || K[0] == K[2]) continue;
        // Swapping two corners reverses the face and changes this parity.
        const bool Odd = ((K[0] > K[1]) != (K[1] > K[2])) != (K[0] > K[2]);
        std::sort(K, K + 3);
        Sides.push_back({Mix(Mix(K[0]) ^ K[1]) ^ K[2], F, Odd});
    }
    std::sort(Sides.begin(), Sides.end(), [](const Side& A, const Side& B) { return A.Key < B.Key; });
    std::vector<bool> Paired(Count);
    for (std::size_t I = 0; I < Sides.size();)
    {
        std::size_t End = I;
        bool Seen[2]{};
        for (; End < Sides.size() && Sides[End].Key == Sides[I].Key; ++End) Seen[Sides[End].Odd] = true;
        if (Seen[0] && Seen[1]) for (std::size_t J = I; J < End; ++J) Paired[Sides[J].Face] = true;
        I = End;
    }
    return Paired;
}

// Python can feed decoded inputs directly to this portable check. The
// game and editor do not depend on the verifier or an external zlib SDK.
static bool ReadBytes(std::vector<std::uint8_t>& Bytes,const char* Path,bool Stream=false)
{
    if (!Stream)
    {
        if (!Path) return false;
        std::ifstream File(Path,std::ios::binary);
        if (!File) return false;
        Bytes.assign(std::istreambuf_iterator<char>(File),{});
        return !File.bad();
    }
    std::uint8_t Size[4];
    if (!std::cin.read(reinterpret_cast<char*>(Size),4)) return false;
    const auto N=std::uint32_t(Size[0]) | (std::uint32_t(Size[1])<<8) |
                 (std::uint32_t(Size[2])<<16) | (std::uint32_t(Size[3])<<24);
    if (N==0) return ReadBytes(Bytes,Path);
    if (N<16 || N>256*1024*1024+24) return false;
    Bytes.resize(N);
    return bool(std::cin.read(reinterpret_cast<char*>(Bytes.data()),N));
}

static bool SupporterCheck(char** paths)
{
    using namespace KoopSupportMould;
    std::vector<unsigned char> Input[2];
    View Shapes[2];
    for (int I=0;I<2;++I)
    {
        if (!ReadBytes(Input[I],paths ? paths[I] : nullptr,!paths)) return false;
        if (!Shapes[I].Open(Input[I].data(),Input[I].size())) return false;
    }
    Mesh Close;
    if (Close.Fit(Shapes[0],Shapes[0]) || !Close.Fit(Shapes[0],Shapes[1]) ||
        Close.Fit(Shapes[0],Shapes[1]) || Close.Vertices!=Shapes[1].Vertices ||
        Close.Indices!=Shapes[1].Indices) return false;
    float Bottom=60.f;
    bool Dye=false;
    for (U32 J=0; J<Close.Vertices; ++J)
    {
        const auto V=Close.At(J);
        const float Y=std::abs(V.P[1]);
        if (!(Y<=24.001f && V.P[2]>=-16.f && V.P[2]<=180.f && V.Tags[0]==1.f &&
              V.Tags[1]>=0.f && V.Tags[1]<=1.f)) return false;
        if (V.Tags[1]>.9f) Dye=true;
        for (float C:V.Colour) if (!(C>=0 && C<=1.001f)) return false;
        if (V.P[0]>-12.f && Y<14.f && V.P[2]>33.f) Bottom=std::min(Bottom,V.P[2]);
    }
    if (!Dye || std::abs(Bottom-43.f)>.05f) return false;
    for (U32 J=0; J<Close.Indices; ++J) if (Close.Index(J)>=Close.Vertices) return false;
    std::cout<<"Seated supporters: "<<Close.Vertices<<" vertices, "
             <<Close.Indices/3<<" close and "<<Shapes[0].Indices/3<<" far triangles\n";
    return true;
}

// A square letter with a counter. Its two shoulders follow the same
// measured offsets as a named, raised sign in street-signs.js.
static bool CheckLetters(std::vector<std::uint8_t>& Sheet)
{
    using namespace KoopChannelLetters;
    const auto Pixel=[&](Id X,Id Y)->auto& { return Sheet[24+4096*Y+X]; };
    Pixel(32,32)=255;
    for (Id Y=8;Y<56;++Y) for (Id X=8;X<56;++X)
        if (X<18 || X>=46 || Y<18 || Y>=46) Pixel(64+X,Y)=255;
    KoopTexture::View Mask;
    if (!Mask.Open(Sheet.data(),Sheet.size(),true) || Trace(Mask,64,0).size()!=2 ||
        !Trace(Mask,0,0).empty() || !Trace(Mask,4096,0).empty()) return false;
    std::vector<std::uint8_t> Data(16+12*sizeof(Point)+18*4);
    const Id Header[4]={0x314d574b,12,18,14};
    std::memcpy(Data.data(),Header,16);
    const float Offset[3]={0.f,4.5f,8.5f};
    for (Id I=0;I<3;++I)
    {
        for (Id J=0;J<4;++J)
        {
            Point P{};
            P.P[0]=(J==1 || J==2) ? 64.f : 0.f;
            P.P[1]=Offset[I]; P.P[2]=J<2 ? 64.f : 0.f;
            P.N[1]=-1.f;
            P.UV[0]=(64.f+P.P[0])/4096.f; P.UV[1]=(64.f-P.P[2])/4096.f;
            P.Tags[0]=I ? 0.f : 1.25f; P.Tags[1]=.4f;
            P.Colour[0]=float(3-I)*.24f; P.Colour[3]=1.f;
            std::memcpy(Data.data()+16+sizeof(Point)*(4*I+J),&P,sizeof(P));
        }
        const Id B=4*I,Indices[6]={B,B+1,B+2,B,B+2,B+3};
        std::memcpy(Data.data()+16+12*sizeof(Point)+I*24,Indices,24);
    }
    KoopGeometry::View Input;
    Mesh Close;
    if (!Input.Open(Data.data(),Data.size()) || !Close.Form(Input,Mask) || Close.Letters!=1 ||
        Close.Indices<=18 || Close.Vertices<=12) return false;
    for (Id I=0;I<Input.Vertices;++I)
    {
        const auto Original=Input.At(I);
        if (std::memcmp(&Original,&Close.At(I),sizeof(Point))) return false;
    }
    bool Hole=false,Outside=false;
    for (Id I=18;I<Close.Indices;I+=3)
    {
        const auto& A=Close.At(Close.Index(I));
        const auto& B=Close.At(Close.Index(I+1));
        const auto& C=Close.At(Close.Index(I+2));
        const auto Area=Cross(Delta(Position(B),Position(A)),Delta(Position(C),Position(A)));
        if (Dot(Area,Normal(A))>=0 || A.Tags[0]!=0.f || A.Tags[1]!=.4f || Length(Normal(A))<.99) return false;
        Hole|=A.P[0]>17.f && A.P[0]<19.f && A.N[0]>.99f;
        Outside|=A.P[0]>7.f && A.P[0]<9.f && A.N[0]<-.99f;
    }
    // A neighbouring mark touching the glyph, or one mismatched plate,
    // must leave just the original artwork.
    Pixel(64,32)=255;
    if (Mesh{}.Form(Input,Mask)) return false;
    Pixel(64,32)=0;
    const float Shift=4.9f;
    std::memcpy(Data.data()+16+sizeof(Point)*4+4,&Shift,4);
    return Hole && Outside && !Mesh{}.Form(Input,Mask);
}

int main(int argc, char** argv)
{
    const bool Decoded=argc==2 && std::string(argv[1])=="--decoded";
    const bool Pair=argc==2 && std::string(argv[1])=="--supporters-decoded";
#ifdef _WIN32
    if ((Decoded || Pair) && _setmode(_fileno(stdin),_O_BINARY)==-1) return 1;
#endif
    if (Pair) return SupporterCheck(nullptr) && std::cin.peek()==EOF ? 0 : 23;
    if (argc==4 && std::string(argv[1])=="--supporters") return SupporterCheck(argv+2) ? 0 : 23;
    std::uint64_t Faces = 0, Tested = 0, Flipped = 0, Sheets = 0;
    std::vector<std::pair<std::uint64_t, std::string>> Worst;
    std::vector<std::string> Files(argv+(Decoded?2:1), argv+argc);
    if (Files.empty())
    {
        std::string Line;
        while (std::getline(std::cin, Line))
        {
            if (Decoded && Line.empty()) break;
            if (!Line.empty()) Files.push_back(Line);
        }
    }
    if (Files.empty()) return 1;
    if (KoopArc::Rise(.4, 0., 981.) != 0 || KoopArc::Rise(.4, .5, 981.) != 0 ||
        std::abs(KoopArc::Rise(.4, .2, 981.) - 19.62) > .001) return 7;
    if (!CheckMigration() || !CheckMigration(true)) return 11;
    using KoopDetail::Tree;
    static_assert(Tree(1e8, 1000., 1000., 0)==2 && Tree(1e8, 999., 1000., 1)==1);
    static_assert(Tree(1e8, 830., 1000., 2)==2 && Tree(1e8, 829., 1000., 2)==1);
    static_assert(Tree(1e8, 360., 1000., 0)==1 && Tree(1e8, 359., 1000., 0)==0);
    static_assert(Tree(1e8, 300., 1000., 1)==1 && Tree(1e8, 299., 1000., 1)==0);
    static_assert(Tree(1e8, 250., 4000., 0)==2 && Tree(0., 100., 200., 0)==2);
    if (!CheckRipples()) return 12;
    if (!CheckGround()) return 24;
    if (!CheckBakeWindow()) return 32;
    if (!CheckSurveyGrain()) return 33;
    using KoopDetail::Select;
    if (Select(300,0,true,true) != 2 || Select(6500,2,true,true) != 1 ||
        Select(24000,1,true,true) != 0 || Select(300,0,true,false) != 1 ||
        Select(300,0,false,false) != 0 || Select(4500,2,true,true) != 2 ||
        Select(4500,1,true,true) != 1) return 6;
    if (Select(7999,0,true,true,true) != 2 || Select(8000,0,true,true,true) != 1 ||
        Select(9399,2,true,true,true) != 2 || Select(9400,2,true,true,true) != 1 ||
        Select(21999,0,true,false,true) != 1 || Select(22000,0,true,false,true) != 0 ||
        Select(23999,1,true,false,true) != 1 || Select(24000,1,true,false,true) != 0 ||
        Select(7900,0,false,false,true) != 0 || Select(7900,0,false,true,true) != 2) return 10;
    std::uint8_t Texture[28]{'K','W','T','1', 1,0,0,0, 1,0,0,0, 2,0,0,0, 0,0,0,0, 1,0,0,0, 255,127,128,255};
    KoopTexture::View Image;
    if (!Image.Open(Texture, sizeof Texture) || Image.Mode != 2 || Image.WrapT != 1 ||
        Image.Pixels[1] != 127 || Image.Open(Texture, 27) || Image.Pixels) return 8;
    for (const int Index : {0,4,8,12,16,20})
    {
        auto Value = Texture[Index];
        Texture[Index] = 255;
        if (Image.Open(Texture, 28)) return 9;
        Texture[Index] = Value;
    }
    {
        KoopLettering::Frame Frame;
        double Origin[5]={3,-2,-75000,75000,0};
        if (!Frame.Open(Origin) || Frame.East!=3750 || Frame.South!=-1250) return 25;
        const auto A=Frame.Project(-123,310,-1,0);
        const auto B=Frame.Project(-123,310,0,1);
        if (std::abs(A.Along-3753.1f)>.001f || std::abs(B.Along-1248.77f)>.001f ||
            !(A.Phase>=0 && A.Phase<1 && A.Phase==B.Phase)) return 26;
        Origin[2]=25000;
        if (Frame.Open(Origin)) return 27;
    }
    {
        std::vector<std::uint8_t> Sheet(24+4096u*4096u);
        std::copy_n(Texture,24,Sheet.begin());
        Sheet[4]=Sheet[8]=0;
        Sheet[5]=Sheet[9]=16;
        Sheet[12]=3;
        Sheet[16]=1;
        Sheet.back()=217;
        if (Image.Open(Sheet.data(),Sheet.size()) || !Image.Open(Sheet.data(),Sheet.size(),true) ||
            Image.Pixels[4096u*4096u-1]!=217 || Image.Open(Sheet.data(),Sheet.size()-1,true)) return 29;
        if (!CheckLetters(Sheet)) return 31;
        Sheet[16]=0;
        if (Image.Open(Sheet.data(),Sheet.size(),true)) return 30;
    }
    unsigned Maps = 0;
    for (const auto& Name : Files)
    {
        std::vector<std::uint8_t> Bytes;
        if (!ReadBytes(Bytes,Name.c_str(),Decoded)) return 1;
        if (Name.size() >= 4 && Name.substr(Name.size()-4) == ".kwt")
        {
            if (!Image.Open(Bytes.data(), Bytes.size(),true) || Image.Open(Bytes.data(), Bytes.size()-1,true)) return 10;
            ++Maps;
            continue;
        }
        KoopGeometry::View M;
        if (Bytes.size() < 16 || M.Open(Bytes.data(), Bytes.size() - 1) ||
            !M.Open(Bytes.data(), Bytes.size())) return 2;
        Faces += M.Indices / 3;
        const auto Paired = TwoSided(M);
        const auto Before = Flipped;
        for (unsigned int t = 0; t < M.Indices; t += 3)
        {
            if (Paired[t / 3]) { ++Sheets; continue; }
            const auto A = M.At(M.Index(t)), B = M.At(M.Index(t + 1)), C = M.At(M.Index(t + 2));
            double U[3]{}, V[3]{}, N[3]{};
            for (int j = 0; j < 3; ++j)
            {
                U[j] = C.P[j] - A.P[j];
                V[j] = B.P[j] - A.P[j];
                N[j] = A.N[j] + B.N[j] + C.N[j];
            }
            double S = 0;
            for (int j = 0; j < 3; ++j)
                S += N[j] * (U[(j+1)%3]*V[(j+2)%3] - U[(j+2)%3]*V[(j+1)%3]);
            if (std::abs(S) > 0.1) { ++Tested; if (S < 0) ++Flipped; }
        }
        if (Flipped > Before) Worst.push_back({Flipped - Before, Name});
        std::fill(Bytes.end() - 4, Bytes.end(), 255);
        if (M.Open(Bytes.data(), Bytes.size())) return 3;
        std::fill(Bytes.begin() + 4, Bytes.begin() + 8, 255);
        if (M.Open(Bytes.data(), Bytes.size())) return 4;
    }
    if (Decoded && std::cin.peek()!=EOF) return 1;
    std::cout << "KWM1: " << (Files.size()-Maps) << " meshes, " << Maps << " PBR maps, " << Faces << " faces. " << Tested
              << " non-orthogonal normal samples, opposing " << Flipped << ". Left out " << Sheets
              << " faces of two-sided sheets.\n";
    if (Faces && Tested && Flipped * 100 < Tested) return 0;
    // Say which models, so that a mirrored one is found without a debugger.
    std::cerr << "One face in a hundred or more turns away from its normals. A model may be mirrored without its faces reversed.\n";
    std::sort(Worst.begin(), Worst.end(), [](const auto& A, const auto& B) { return A.first > B.first; });
    for (std::size_t I = 0; I < Worst.size() && I < 5; ++I)
        std::cerr << "  " << Worst[I].first << " faces in " << Worst[I].second << "\n";
    return 5;
}
