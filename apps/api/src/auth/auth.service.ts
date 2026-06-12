import { Injectable } from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import { PrismaService } from "../prisma/prisma.service";
import { LoginDto } from "./dto";

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService
  ) {}

  async login(dto: LoginDto) {
    const fallbackUser = {
      id: `local-${Buffer.from(dto.email).toString("base64url")}`,
      email: dto.email,
      name: dto.name ?? dto.email.split("@")[0],
      skills: [],
      passwordHash: null,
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

    const user = await this.prisma.user
      .upsert({
        where: { email: dto.email },
        update: { name: dto.name ?? dto.email.split("@")[0] },
        create: {
          email: dto.email,
          name: dto.name ?? dto.email.split("@")[0],
          skills: []
        }
      })
      .catch(() => fallbackUser);

    return {
      accessToken: await this.jwt.signAsync({ sub: user.id, email: user.email }),
      user
    };
  }
}
