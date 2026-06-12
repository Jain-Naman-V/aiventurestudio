import { Injectable, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { emailFromLocalUserId, localProfiles } from "./local-profile.store";
import { UpsertProfileDto } from "./users.dto";

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  async findById(userId: string, email?: string) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } }).catch(() => null);
    const localProfile = localProfiles.get(userId);
    if (!user && localProfile) return localProfile;

    if (!user && userId.startsWith("local-")) {
      return {
        id: userId,
        name: email?.split("@")[0] ?? emailFromLocalUserId(userId)?.split("@")[0] ?? "Local User",
        email: email ?? emailFromLocalUserId(userId) ?? "local@example.com",
        skills: [],
        budget: null,
        availableTime: null,
        goal: null,
        experienceLevel: null,
        industryInterest: null,
        riskAppetite: null,
        businessType: null,
        revenueGoal: null,
        teamSize: null,
        location: null,
        createdAt: new Date()
      };
    }
    if (!user) throw new NotFoundException("User not found");
    return user;
  }

  updateProfile(userId: string, dto: UpsertProfileDto) {
    return this.prisma.user
      .update({
        where: { id: userId },
        data: {
          name: dto.name,
          skills: dto.skills,
          budget: dto.budget,
          availableTime: dto.availableTime,
          goal: dto.goal,
          experienceLevel: dto.experienceLevel,
          industryInterest: dto.industryInterest,
          riskAppetite: dto.riskAppetite,
          businessType: dto.businessType,
          revenueGoal: dto.revenueGoal,
          teamSize: dto.teamSize,
          location: dto.location
        }
      })
      .catch(() => {
        if (!userId.startsWith("local-")) throw new NotFoundException("User not found");
        const profile = {
          id: userId,
          email: emailFromLocalUserId(userId) ?? "local@example.com",
          createdAt: new Date(),
          ...dto
        };
        localProfiles.set(userId, profile);
        return profile;
      });
  }
}
