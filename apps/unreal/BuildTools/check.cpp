// Standalone smoke test for the actual C++ reader used by the Unreal commandlet.
#include "../Source/KOOPWorld/Public/KoopMesh.h"
#include "../Source/KOOPWorldEditor/KwtReader.h"
#include "../Source/KOOPWorld/KoopDetail.h"
#include "../Source/KOOPWorld/Public/KoopArc.h"
#include <algorithm>
#include <fstream>
#include <iostream>
#include <iterator>
#include <string>
#include <vector>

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

int main(int argc, char** argv)
{
    std::uint64_t Faces = 0, Tested = 0, Flipped = 0;
    std::vector<std::string> Files(argv+1, argv+argc);
    if (Files.empty())
    {
        std::string Line;
        while (std::getline(std::cin, Line)) if (!Line.empty()) Files.push_back(Line);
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
    unsigned Maps = 0;
    for (const auto& Name : Files)
    {
        std::ifstream File(Name, std::ios::binary);
        std::vector<std::uint8_t> Bytes((std::istreambuf_iterator<char>(File)), {});
        if (Name.size() >= 4 && Name.substr(Name.size()-4) == ".kwt")
        {
            if (!Image.Open(Bytes.data(), Bytes.size()) || Image.Open(Bytes.data(), Bytes.size()-1)) return 10;
            ++Maps;
            continue;
        }
        KoopGeometry::View M;
        if (Bytes.size() < 16 || M.Open(Bytes.data(), Bytes.size() - 1) ||
            !M.Open(Bytes.data(), Bytes.size())) return 2;
        Faces += M.Indices / 3;
        for (unsigned int t = 0; t < M.Indices; t += 3)
        {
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
        std::fill(Bytes.end() - 4, Bytes.end(), 255);
        if (M.Open(Bytes.data(), Bytes.size())) return 3;
        std::fill(Bytes.begin() + 4, Bytes.begin() + 8, 255);
        if (M.Open(Bytes.data(), Bytes.size())) return 4;
    }
    std::cout << "KWM1: " << (Files.size()-Maps) << " meshes, " << Maps << " PBR maps, " << Faces << " faces. " << Tested
              << " non-orthogonal normal samples, opposing " << Flipped << ".\n";
    return Faces && Tested && Flipped * 100 < Tested ? 0 : 5;
}
