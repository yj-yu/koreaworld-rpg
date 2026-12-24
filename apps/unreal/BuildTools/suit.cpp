// Puts points of the baked suit where the engine draws them. Standard input has
// one point a line: moves with a limb, is it a leg, joint, point (cm).
#include "../Source/KOOPWorld/Public/KoopLayers.h"

#include <fstream>
#include <iomanip>
#include <iostream>
#include <iterator>
#include <vector>

using KoopLive::Position;

static Position Turn(const float* Q,Position P)
{
    const float X=2*(Q[1]*P.Z-Q[2]*P.Y),Y=2*(Q[2]*P.X-Q[0]*P.Z),Z=2*(Q[0]*P.Y-Q[1]*P.X);
    return {P.X+Q[3]*X+Q[1]*Z-Q[2]*Y,P.Y+Q[3]*Y+Q[2]*X-Q[0]*Z,P.Z+Q[3]*Z+Q[0]*Y-Q[1]*X};
}

int main(int Count,char** Names)
{
    if (Count!=2) return 1;
    std::ifstream In(Names[1],std::ios::binary);
    const std::vector<char> Data(std::istreambuf_iterator<char>(In),{});
    KoopLayers::Frame Layers;
    if (!Layers.Open(reinterpret_cast<const KoopLive::Byte*>(Data.data()),Data.size()) ||
        !Layers.HasSuit || !Layers.HasPose) return 2;
    const auto& Pose=Layers.Posed;
    const auto At=Layers.Base.State.Player;
    int Moves,Leg;
    Position J,P;
    std::cout << std::setprecision(9);
    while (std::cin >> Moves >> Leg >> J.X >> J.Y >> J.Z >> P.X >> P.Y >> P.Z)
    {
        // As FPartMotion::Flight and Refresh in KoopLive.cpp.
        if (Moves)
        {
            P=Turn(Pose.Limb(Leg!=0,J.Y),{P.X-J.X,P.Y-J.Y,P.Z-J.Z});
            P={P.X+J.X,P.Y+J.Y,P.Z+J.Z};
        }
        P=Turn(Pose.Body,P);
        std::cout << P.X+At.X+Pose.Offset.X << ' ' << P.Y+At.Y+Pose.Offset.Y << ' ' << P.Z+At.Z+Pose.Offset.Z << '\n';
    }
}
