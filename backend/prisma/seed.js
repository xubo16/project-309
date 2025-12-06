/*
 * CSSU Rewards System - Seed Script
 * 创建精美的测试数据，包含完整的用户故事和交易历史
 */
'use strict';

const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcrypt');

const prisma = new PrismaClient();

// 通用密码：Password123!
const COMMON_PASSWORD = 'Password123!';

async function main() {
    console.log('🌱 开始播种数据...\n');

    // 清空现有数据
    console.log('🗑️  清理现有数据...');
    await prisma.userPromotion.deleteMany();
    await prisma.eventGuest.deleteMany();
    await prisma.eventOrganizer.deleteMany();
    await prisma.transaction.deleteMany();
    await prisma.promotion.deleteMany();
    await prisma.event.deleteMany();
    await prisma.user.deleteMany();
    console.log('✅ 清理完成\n');

    const hashedPassword = await bcrypt.hash(COMMON_PASSWORD, 10);
    const now = new Date();

    // ===== 1. 创建用户（15个） =====
    console.log('👥 创建用户...');

    const users = await Promise.all([
        // 超级用户
        prisma.user.create({
            data: {
                utorid: 'admin001',
                name: 'Dr. Sarah Chen',
                email: 'admin001@mail.utoronto.ca',
                password: hashedPassword,
                role: 'superuser',
                verified: true,
                points: 2500,
                birthday: '1985-03-15',
                lastLogin: new Date()
            }
        }),

        // 经理们
        prisma.user.create({
            data: {
                utorid: 'manager1',
                name: 'Alex Rivera',
                email: 'manager1@mail.utoronto.ca',
                password: hashedPassword,
                role: 'manager',
                verified: true,
                points: 1800,
                birthday: '1998-07-22',
                lastLogin: new Date()
            }
        }),
        prisma.user.create({
            data: {
                utorid: 'manager2',
                name: 'Emma Thompson',
                email: 'manager2@mail.utoronto.ca',
                password: hashedPassword,
                role: 'manager',
                verified: true,
                points: 1650,
                birthday: '1997-11-08',
                lastLogin: new Date()
            }
        }),

        // 收银员们
        prisma.user.create({
            data: {
                utorid: 'cashier1',
                name: 'Mike Johnson',
                email: 'cashier1@mail.utoronto.ca',
                password: hashedPassword,
                role: 'cashier',
                verified: true,
                points: 850,
                birthday: '1999-05-12',
                lastLogin: new Date()
            }
        }),
        prisma.user.create({
            data: {
                utorid: 'cashier2',
                name: 'Lisa Wang',
                email: 'cashier2@mail.utoronto.ca',
                password: hashedPassword,
                role: 'cashier',
                verified: true,
                points: 920,
                birthday: '2000-02-28',
                lastLogin: new Date()
            }
        }),

        // 普通用户们（10个）
        prisma.user.create({
            data: {
                utorid: 'alice001',
                name: 'Alice Zhang',
                email: 'alice001@mail.utoronto.ca',
                password: hashedPassword,
                role: 'regular',
                verified: true,
                points: 1250,
                birthday: '2002-01-15',
                lastLogin: new Date()
            }
        }),
        prisma.user.create({
            data: {
                utorid: 'bob0002',
                name: 'Bob Smith',
                email: 'bob0002@mail.utoronto.ca',
                password: hashedPassword,
                role: 'regular',
                verified: true,
                points: 980,
                birthday: '2001-09-23',
                lastLogin: new Date()
            }
        }),
        prisma.user.create({
            data: {
                utorid: 'carol03',
                name: 'Carol Martinez',
                email: 'carol03@mail.utoronto.ca',
                password: hashedPassword,
                role: 'regular',
                verified: true,
                points: 1420,
                birthday: '2002-06-10',
                lastLogin: new Date()
            }
        }),
        prisma.user.create({
            data: {
                utorid: 'david04',
                name: 'David Kim',
                email: 'david04@mail.utoronto.ca',
                password: hashedPassword,
                role: 'regular',
                verified: true,
                points: 760,
                birthday: '2003-03-08',
                lastLogin: new Date()
            }
        }),
        prisma.user.create({
            data: {
                utorid: 'emily05',
                name: 'Emily Brown',
                email: 'emily05@mail.utoronto.ca',
                password: hashedPassword,
                role: 'regular',
                verified: true,
                points: 1580,
                birthday: '2001-12-20',
                lastLogin: new Date()
            }
        }),
        prisma.user.create({
            data: {
                utorid: 'frank06',
                name: 'Frank Liu',
                email: 'frank06@mail.utoronto.ca',
                password: hashedPassword,
                role: 'regular',
                verified: true,
                points: 640,
                birthday: '2002-08-14',
                lastLogin: new Date()
            }
        }),
        prisma.user.create({
            data: {
                utorid: 'grace07',
                name: 'Grace Park',
                email: 'grace07@mail.utoronto.ca',
                password: hashedPassword,
                role: 'regular',
                verified: true,
                points: 890,
                birthday: '2003-04-25',
                lastLogin: new Date(now.getTime() - 2 * 24 * 60 * 60 * 1000)
            }
        }),
        prisma.user.create({
            data: {
                utorid: 'henry08',
                name: 'Henry Chen',
                email: 'henry08@mail.utoronto.ca',
                password: hashedPassword,
                role: 'regular',
                verified: true,
                points: 1120,
                birthday: '2001-11-30',
                lastLogin: new Date(now.getTime() - 5 * 24 * 60 * 60 * 1000)
            }
        }),
        prisma.user.create({
            data: {
                utorid: 'iris009',
                name: 'Iris Patel',
                email: 'iris009@mail.utoronto.ca',
                password: hashedPassword,
                role: 'regular',
                verified: false, // 未验证用户
                points: 320,
                birthday: '2003-07-18',
                lastLogin: null
            }
        }),
        prisma.user.create({
            data: {
                utorid: 'jack010',
                name: 'Jack Wilson',
                email: 'jack010@mail.utoronto.ca',
                password: hashedPassword,
                role: 'regular',
                verified: false, // 未验证用户
                points: 0,
                birthday: '2002-10-05',
                lastLogin: null
            }
        })
    ]);

    console.log(`✅ 创建了 ${users.length} 个用户\n`);

    // ===== 2. 创建促销（8个） =====
    console.log('🎁 创建促销...');

    const promotions = await Promise.all([
        prisma.promotion.create({
            data: {
                name: '🎉 新生欢迎奖励',
                description: '首次购买满$10立即获得50积分奖励！欢迎加入CSSU大家庭',
                type: 'onetime',
                startTime: new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000),
                endTime: new Date(now.getTime() + 60 * 24 * 60 * 60 * 1000),
                minSpending: 10,
                points: 50
            }
        }),
        prisma.promotion.create({
            data: {
                name: '⚡ 双倍积分周',
                description: '本周所有消费享受双倍积分！每消费$1额外获得1积分',
                type: 'automatic',
                startTime: new Date(now.getTime() - 5 * 24 * 60 * 60 * 1000),
                endTime: new Date(now.getTime() + 2 * 24 * 60 * 60 * 1000),
                minSpending: 5,
                rate: 0.01 // 每$1额外1积分
            }
        }),
        prisma.promotion.create({
            data: {
                name: '🌟 周末特惠',
                description: '周末消费满$20送100积分！周末来CSSU享受优惠',
                type: 'automatic',
                startTime: new Date(now.getTime() - 3 * 24 * 60 * 60 * 1000),
                endTime: new Date(now.getTime() + 4 * 24 * 60 * 60 * 1000),
                minSpending: 20,
                points: 100
            }
        }),
        prisma.promotion.create({
            data: {
                name: '💰 大额消费回馈',
                description: '单笔消费满$50即送200积分！一次性优惠，先到先得',
                type: 'onetime',
                startTime: new Date(now.getTime() - 15 * 24 * 60 * 60 * 1000),
                endTime: new Date(now.getTime() + 45 * 24 * 60 * 60 * 1000),
                minSpending: 50,
                points: 200
            }
        }),
        prisma.promotion.create({
            data: {
                name: '🎊 节日狂欢',
                description: '节日特别活动！每消费$1额外获得2积分，疯狂积分季',
                type: 'automatic',
                startTime: new Date(now.getTime() - 1 * 24 * 60 * 60 * 1000),
                endTime: new Date(now.getTime() + 20 * 24 * 60 * 60 * 1000),
                minSpending: 15,
                rate: 0.02
            }
        }),
        prisma.promotion.create({
            data: {
                name: '🍂 秋季特惠',
                description: '秋季限定！消费满$30送150积分',
                type: 'automatic',
                startTime: new Date(now.getTime() - 10 * 24 * 60 * 60 * 1000),
                endTime: new Date(now.getTime() + 20 * 24 * 60 * 60 * 1000),
                minSpending: 30,
                points: 150
            }
        }),
        prisma.promotion.create({
            data: {
                name: '🎓 期中考加油包',
                description: '期中考期间特别优惠！单笔满$25送120积分，为学习加油',
                type: 'onetime',
                startTime: new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000),
                endTime: new Date(now.getTime() + 14 * 24 * 60 * 60 * 1000),
                minSpending: 25,
                points: 120
            }
        }),
        prisma.promotion.create({
            data: {
                name: '📚 [已过期] 开学促销',
                description: '这是一个已经过期的促销活动',
                type: 'automatic',
                startTime: new Date(now.getTime() - 60 * 24 * 60 * 60 * 1000),
                endTime: new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000),
                minSpending: 10,
                points: 30
            }
        })
    ]);

    console.log(`✅ 创建了 ${promotions.length} 个促销\n`);

    // ===== 3. 创建活动（8个） =====
    console.log('🎪 创建活动...');

    const events = await Promise.all([
        prisma.event.create({
            data: {
                name: '🎉 CSSU 秋季迎新会',
                description: '欢迎所有新生加入计算机科学学生会！现场有免费披萨、饮料和精彩游戏。来认识新朋友，了解CSSU的各种活动和资源！',
                location: 'Bahen Centre BA 1234',
                startTime: new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000),
                endTime: new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000 + 3 * 60 * 60 * 1000),
                capacity: 80,
                pointsAllocated: 2000,
                pointsRemain: 1600,
                pointsAwarded: 400,
                published: true
            }
        }),
        prisma.event.create({
            data: {
                name: '💻 Web开发技术讲座',
                description: '资深工程师分享现代Web开发技术栈：React、Node.js、PostgreSQL。适合想提升全栈开发能力的同学。包含实战demo和Q&A环节。',
                location: 'Bahen Centre BA 2135',
                startTime: new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000),
                endTime: new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000 + 2 * 60 * 60 * 1000),
                capacity: 50,
                pointsAllocated: 1000,
                pointsRemain: 1000,
                pointsAwarded: 0,
                published: true
            }
        }),
        prisma.event.create({
            data: {
                name: '🏆 24小时编程马拉松',
                description: '挑战你的极限！24小时不间断编程挑战赛，丰厚奖品等你来拿。提供免费餐饮、能量饮料和休息区。组队参加或单人挑战都可以！',
                location: 'Myhal Centre MY 150',
                startTime: new Date(now.getTime() + 14 * 24 * 60 * 60 * 1000),
                endTime: new Date(now.getTime() + 15 * 24 * 60 * 60 * 1000),
                capacity: 120,
                pointsAllocated: 6000,
                pointsRemain: 6000,
                pointsAwarded: 0,
                published: true
            }
        }),
        prisma.event.create({
            data: {
                name: '📝 简历修改工作坊',
                description: '职业发展必修课！专业HR和资深面试官手把手教你打造完美简历。一对一简历修改，模拟面试，LinkedIn优化建议。',
                location: 'Bahen Centre BA 1190',
                startTime: new Date(now.getTime() + 10 * 24 * 60 * 60 * 1000),
                endTime: new Date(now.getTime() + 10 * 24 * 60 * 60 * 1000 + 2.5 * 60 * 60 * 1000),
                capacity: null, // 无人数限制
                pointsAllocated: 1500,
                pointsRemain: 1500,
                pointsAwarded: 0,
                published: true
            }
        }),
        prisma.event.create({
            data: {
                name: '🎮 游戏之夜',
                description: '放松一下！各种桌游、电子游戏任你玩。Switch、PS5、桌游应有尽有。免费零食饮料，带上你的朋友一起来！',
                location: 'Student Lounge BA B026',
                startTime: new Date(now.getTime() + 5 * 24 * 60 * 60 * 1000),
                endTime: new Date(now.getTime() + 5 * 24 * 60 * 60 * 1000 + 4 * 60 * 60 * 1000),
                capacity: 60,
                pointsAllocated: 1200,
                pointsRemain: 1200,
                pointsAwarded: 0,
                published: true
            }
        }),
        prisma.event.create({
            data: {
                name: '📚 CSC309期末复习会',
                description: '期末考试冲刺！高分学长学姐带你梳理重点知识，分享考试技巧。提供历年试题和复习资料。',
                location: 'Bahen Centre BA 1160',
                startTime: new Date(now.getTime() + 25 * 24 * 60 * 60 * 1000),
                endTime: new Date(now.getTime() + 25 * 24 * 60 * 60 * 1000 + 3 * 60 * 60 * 1000),
                capacity: 100,
                pointsAllocated: 3000,
                pointsRemain: 3000,
                pointsAwarded: 0,
                published: true
            }
        }),
        prisma.event.create({
            data: {
                name: '🤖 AI/ML研讨会',
                description: '探索人工智能和机器学习的最新趋势。嘉宾演讲、技术demo、networking机会。适合对AI感兴趣的所有同学。',
                location: 'Bahen Centre BA 1170',
                startTime: new Date(now.getTime() + 20 * 24 * 60 * 60 * 1000),
                endTime: new Date(now.getTime() + 20 * 24 * 60 * 60 * 1000 + 2 * 60 * 60 * 1000),
                capacity: 70,
                pointsAllocated: 1800,
                pointsRemain: 1800,
                pointsAwarded: 0,
                published: true
            }
        }),
        prisma.event.create({
            data: {
                name: '🔒 [未发布] 神秘活动策划中',
                description: '敬请期待！一个超级特别的活动正在策划中...',
                location: 'TBA',
                startTime: new Date(now.getTime() + 60 * 24 * 60 * 60 * 1000),
                endTime: new Date(now.getTime() + 60 * 24 * 60 * 60 * 1000 + 2 * 60 * 60 * 1000),
                capacity: 50,
                pointsAllocated: 1000,
                pointsRemain: 1000,
                pointsAwarded: 0,
                published: false
            }
        })
    ]);

    console.log(`✅ 创建了 ${events.length} 个活动\n`);

    // ===== 4. 添加活动组织者和参与者 =====
    console.log('🎯 配置活动组织者和参与者...');

    // 添加组织者
    await prisma.eventOrganizer.createMany({
        data: [
            { eventId: events[0].id, userId: users[1].id }, // Alex管理迎新会
            { eventId: events[1].id, userId: users[1].id }, // Alex管理技术讲座
            { eventId: events[2].id, userId: users[2].id }, // Emma管理编程马拉松
            { eventId: events[3].id, userId: users[2].id }, // Emma管理简历工作坊
        ]
    });

    // 添加参与者（部分活动）
    const eventGuests = [];
    // 迎新会的参与者
    for (let i = 5; i < 13; i++) {
        eventGuests.push({ eventId: events[0].id, userId: users[i].id });
    }
    // 游戏之夜的参与者
    for (let i = 5; i < 10; i++) {
        eventGuests.push({ eventId: events[4].id, userId: users[i].id });
    }

    await prisma.eventGuest.createMany({ data: eventGuests });

    console.log(`✅ 配置完成\n`);

    // ===== 5. 创建交易（40+笔） =====
    console.log('💰 创建交易历史...');

    let transactionCount = 0;

    // Purchase 交易 (12笔)
    const purchases = [
        { userId: 5, spent: 8.50, promoIds: [0], days: 15, cashier: 3 },
        { userId: 6, spent: 15.75, promoIds: [1], days: 12, cashier: 3 },
        { userId: 7, spent: 22.00, promoIds: [2], days: 10, cashier: 4 },
        { userId: 8, spent: 12.50, promoIds: [], days: 8, cashier: 3 },
        { userId: 9, spent: 35.00, promoIds: [4], days: 7, cashier: 4 },
        { userId: 10, spent: 18.25, promoIds: [1], days: 6, cashier: 3 },
        { userId: 11, spent: 9.99, promoIds: [], days: 5, cashier: 4 },
        { userId: 12, spent: 28.50, promoIds: [5], days: 4, cashier: 3 },
        { userId: 5, spent: 55.00, promoIds: [3], days: 3, cashier: 4 },
        { userId: 6, spent: 16.80, promoIds: [4], days: 2, cashier: 3 },
        { userId: 7, spent: 11.20, promoIds: [], days: 1, cashier: 4 },
        { userId: 8, spent: 26.00, promoIds: [6], days: 1, cashier: 3 },
    ];

    for (const p of purchases) {
        let earned = Math.round(p.spent / 0.25); // 基础积分
        const appliedPromos = [];

        // 应用促销
        for (const promoIdx of p.promoIds) {
            const promo = promotions[promoIdx];
            appliedPromos.push(promo.id);

            if (promo.rate) {
                earned += Math.round(p.spent * promo.rate * 100);
            }
            if (promo.points) {
                earned += promo.points;
            }

            // 记录一次性促销使用
            if (promo.type === 'onetime') {
                await prisma.userPromotion.create({
                    data: {
                        userId: users[p.userId].id,
                        promotionId: promo.id
                    }
                });
            }
        }

        await prisma.transaction.create({
            data: {
                userId: users[p.userId].id,
                type: 'purchase',
                amount: earned,
                spent: p.spent,
                earned: earned,
                promotionIds: JSON.stringify(appliedPromos),
                suspicious: false,
                remark: `购买商品 - ${appliedPromos.length > 0 ? '已应用促销' : '无促销'}`,
                createdBy: users[p.cashier].utorid,
                createdAt: new Date(now.getTime() - p.days * 24 * 60 * 60 * 1000)
            }
        });
        transactionCount++;
    }

    // Redemption 交易 (8笔: 5已处理, 3未处理)
    const redemptions = [
        { userId: 6, amount: 100, processed: true, days: 14, cashier: 3 },
        { userId: 7, amount: 150, processed: true, days: 11, cashier: 4 },
        { userId: 9, amount: 80, processed: true, days: 9, cashier: 3 },
        { userId: 11, amount: 120, processed: true, days: 6, cashier: 4 },
        { userId: 5, amount: 200, processed: true, days: 3, cashier: 3 },
        { userId: 8, amount: 90, processed: false, days: 2, cashier: null },
        { userId: 10, amount: 110, processed: false, days: 1, cashier: null },
        { userId: 12, amount: 75, processed: false, days: 0, cashier: null },
    ];

    for (const r of redemptions) {
        await prisma.transaction.create({
            data: {
                userId: users[r.userId].id,
                type: 'redemption',
                amount: -r.amount,
                redeemed: r.amount,
                promotionIds: '[]',
                processed: r.processed,
                processedBy: r.cashier ? users[r.cashier].utorid : null,
                remark: r.processed ? '兑换已完成' : '等待处理',
                createdBy: users[r.userId].utorid,
                createdAt: new Date(now.getTime() - r.days * 24 * 60 * 60 * 1000)
            }
        });
        transactionCount++;
    }

    // Transfer 交易 (10笔 = 5次转账 x 2)
    const transfers = [
        { from: 5, to: 6, amount: 50, days: 13 },
        { from: 7, to: 8, amount: 75, days: 10 },
        { from: 9, to: 5, amount: 60, days: 8 },
        { from: 6, to: 10, amount: 40, days: 5 },
        { from: 11, to: 7, amount: 85, days: 2 },
    ];

    for (const t of transfers) {
        const sender = users[t.from];
        const receiver = users[t.to];
        const txDate = new Date(now.getTime() - t.days * 24 * 60 * 60 * 1000);

        // 发送方交易
        await prisma.transaction.create({
            data: {
                userId: sender.id,
                type: 'transfer',
                amount: -t.amount,
                relatedId: receiver.id,
                promotionIds: '[]',
                remark: `转账给 ${receiver.name}`,
                createdBy: sender.utorid,
                createdAt: txDate
            }
        });

        // 接收方交易
        await prisma.transaction.create({
            data: {
                userId: receiver.id,
                type: 'transfer',
                amount: t.amount,
                relatedId: sender.id,
                promotionIds: '[]',
                remark: `来自 ${sender.name} 的转账`,
                createdBy: sender.utorid,
                createdAt: txDate
            }
        });
        transactionCount += 2;
    }

    // Event 交易 (10笔)
    const eventRewards = [
        { userId: 5, eventId: 0, amount: 50, days: 14, by: 1 },
        { userId: 6, eventId: 0, amount: 50, days: 14, by: 1 },
        { userId: 7, eventId: 0, amount: 50, days: 14, by: 1 },
        { userId: 8, eventId: 0, amount: 50, days: 14, by: 1 },
        { userId: 9, eventId: 0, amount: 50, days: 14, by: 1 },
        { userId: 10, eventId: 0, amount: 50, days: 14, by: 1 },
        { userId: 11, eventId: 0, amount: 50, days: 14, by: 1 },
        { userId: 12, eventId: 0, amount: 50, days: 14, by: 1 },
    ];

    for (const e of eventRewards) {
        await prisma.transaction.create({
            data: {
                userId: users[e.userId].id,
                type: 'event',
                amount: e.amount,
                relatedId: events[e.eventId].id,
                promotionIds: '[]',
                remark: `参加活动 "${events[e.eventId].name}" 的奖励`,
                createdBy: users[e.by].utorid,
                createdAt: new Date(now.getTime() - e.days * 24 * 60 * 60 * 1000)
            }
        });
        transactionCount++;
    }

    // Adjustment 交易 (6笔)
    const adjustments = [
        { userId: 6, amount: 25, relatedId: 1, days: 11, reason: '促销积分补发' },
        { userId: 7, amount: -30, relatedId: 3, days: 9, reason: '错误交易回退' },
        { userId: 9, amount: 40, relatedId: 5, days: 7, reason: '系统故障补偿' },
        { userId: 11, amount: -15, relatedId: 7, days: 4, reason: '重复交易扣除' },
        { userId: 5, amount: 50, relatedId: 9, days: 2, reason: '特殊活动奖励' },
        { userId: 8, amount: 20, relatedId: 12, days: 1, reason: '客服补偿' },
    ];

    for (const a of adjustments) {
        await prisma.transaction.create({
            data: {
                userId: users[a.userId].id,
                type: 'adjustment',
                amount: a.amount,
                relatedId: a.relatedId,
                promotionIds: '[]',
                remark: a.reason,
                createdBy: users[1].utorid, // 经理操作
                createdAt: new Date(now.getTime() - a.days * 24 * 60 * 60 * 1000)
            }
        });
        transactionCount++;
    }

    console.log(`✅ 创建了 ${transactionCount} 笔交易\n`);

    // ===== 6. 输出测试账号信息 =====
    console.log('═══════════════════════════════════════════════════');
    console.log('🎉 数据播种完成！\n');
    console.log('📝 测试账号信息（所有密码均为: Password123!）：\n');
    console.log('👑 超级用户:');
    console.log('   - admin001 (Dr. Sarah Chen) - 2500积分');
    console.log('\n👔 经理:');
    console.log('   - manager1 (Alex Rivera) - 1800积分');
    console.log('   - manager2 (Emma Thompson) - 1650积分');
    console.log('\n💼 收银员:');
    console.log('   - cashier1 (Mike Johnson) - 850积分');
    console.log('   - cashier2 (Lisa Wang) - 920积分');
    console.log('\n👥 普通用户:');
    console.log('   - alice001 (Alice Zhang) - 1250积分 ✅');
    console.log('   - bob0002 (Bob Smith) - 980积分 ✅');
    console.log('   - carol03 (Carol Martinez) - 1420积分 ✅');
    console.log('   - david04 (David Kim) - 760积分 ✅');
    console.log('   - emily05 (Emily Brown) - 1580积分 ✅');
    console.log('   - frank06 (Frank Liu) - 640积分 ✅');
    console.log('   - grace07 (Grace Park) - 890积分 ✅');
    console.log('   - henry08 (Henry Chen) - 1120积分 ✅');
    console.log('   - iris009 (Iris Patel) - 320积分 ❌未验证');
    console.log('   - jack010 (Jack Wilson) - 0积分 ❌未验证');
    console.log('\n📊 统计:');
    console.log(`   - 总用户数: ${users.length}`);
    console.log(`   - 总促销数: ${promotions.length} (${promotions.filter(p => p.endTime > now).length}个有效)`);
    console.log(`   - 总活动数: ${events.length} (${events.filter(e => e.published).length}个已发布)`);
    console.log(`   - 总交易数: ${transactionCount}+`);
    console.log('═══════════════════════════════════════════════════\n');
}

main()
    .catch((e) => {
        console.error('❌ 错误:', e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
