// Exercise the game's actual KWS1 reader without UE. Optional binary output
// lets the web scorer independently replay both sides of every breakpoint.
#include "../Source/KOOPWorld/Public/KoopSkips.h"
#include <fstream>
#include <iostream>
#include <iterator>
#include <vector>

int main(int Argc, char** Argv)
{
    using namespace KoopSkips;
    std::ifstream File("Skips.kws", std::ios::binary);
    std::vector<Byte> Bytes{std::istreambuf_iterator<char>(File), {}};
    auto* Data = Bytes.data();
    const auto Size = Bytes.size();
    if (!Valid(Data, Size) || Valid(Data, Size-1) || Valid(Data, Size+1)) return 1;
    Result Shot{};
    auto Check = [&](int Ms, int Draw, bool Rough, int Prev, int Attempts)
    {
        return Resolve(Data, Size, Ms, Draw, Rough, Prev, Attempts, Shot);
    };
    if (Check(-1,0,false,0,0) || Check(Samples,0,false,0,0) || Check(0,-1,false,0,0) ||
        Check(0,Rolls,false,0,0) || Check(0,0,false,-1,0) || Check(0,0,false,Limit+1,0) ||
        Check(0,0,false,0,-1) || Check(0,0,false,0,INT32_MAX)) return 2;
    if (!Check(600,Rolls-1,false,4,2) || Shot.Count != 12 || Shot.Best != 12 ||
        Shot.Throws != 3 || Shot.Power != 1 || Shot.Gravity != 9.81) return 3;
    // Reject invalid offsets, intervals, scores and launch times.
    const int Base = Rows + Stride * Read<std::uint16_t>(Data+Header);
    for (const int Offset : {0, Header+1, Base+11, Base+15, Base+79})
    {
        const auto Saved = Data[Offset];
        Data[Offset] = 255;
        if (Check(0,0,false,0,0) || Shot.Throws != 3) return 4;
        Data[Offset] = Saved;
    }
    std::ofstream Cases;
    if (Argc == 2) Cases.open(Argv[1], std::ios::binary);
    int Verified = 0;
    for (int Ms = 0; Ms < Samples; ++Ms)
    for (int Rough : {0, 1})
    {
        if (!Check(Ms,0,Rough != 0,0,0)) return 5;
        const auto* Row = Data + Rows + Stride * Read<std::uint16_t>(Data+Header+Ms*2);
        int First = 0;
        for (int I = 0; I < 4 && First < Rolls; ++I)
        {
            const int End = int(Read<std::uint32_t>(Row+8+Rough*32+I*8));
            for (const int Draw : {First, End-1})
            {
                const int Prev = Verified % (Limit + 1);
                if (!Check(Ms,Draw,Rough != 0,Prev,Verified) || Shot.Throws != Verified+1 ||
                    Shot.Best != (Shot.Count > Prev ? Shot.Count : Prev)) return 6;
                if (Argc == 2)
                {
                    const std::int32_t Fields[]{Ms,Draw,Rough,Prev,Shot.Count,Shot.Best,Shot.Throws};
                    Cases.write(reinterpret_cast<const char*>(Fields), sizeof Fields);
                    Cases.write(reinterpret_cast<const char*>(&Shot.Power), 8);
                    Cases.write(reinterpret_cast<const char*>(&Shot.Gravity), 8);
                    static_assert(sizeof(Point) == 32);
                    Cases.write(reinterpret_cast<const char*>(Shot.Points), 32*(Shot.Count+2));
                }
                ++Verified;
            }
            First = End;
        }
        if (First != Rolls) return 7;
    }
    if (Argc == 2 && !Cases.flush()) return 8;
    std::cout << "KWS1: " << Verified << " interval endpoints across " << Samples << " milliseconds.\n";
    return 0;
}
