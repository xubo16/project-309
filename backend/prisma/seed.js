/*
 * CSSU Rewards System - Seed Script
 * Create beautiful test data with complete user stories and transaction history
 */
'use strict';

const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcrypt');

const prisma = new PrismaClient();

// Common password: Password123!
const COMMON_PASSWORD = 'Password123!';

async function main() {
    console.log('🌱 Starting to seed data...\n');

    // Clear existing data
    console.log('🗑️  Cleaning existing data...');
    await prisma.userPromotion.deleteMany();
    await prisma.eventGuest.deleteMany();
    await prisma.eventOrganizer.deleteMany();
    await prisma.transaction.deleteMany();
    await prisma.promotion.deleteMany();
    await prisma.event.deleteMany();
    await prisma.user.deleteMany();
    console.log('✅ Cleanup complete\n');

    const hashedPassword = await bcrypt.hash(COMMON_PASSWORD, 10);
    const now = new Date();

    // ===== 1. Create users (15) =====
    console.log('👥 Creating users...');

    const users = await Promise.all([
        // Superuser
        prisma.user.create({
            data: {
                utorid: 'admin001',
                name: 'Dr. Sarah Chen',
                email: 'ihbooxu@gmail.com',
                password: hashedPassword,
                role: 'superuser',
                verified: true,
                points: 2500,
                birthday: '1985-03-15',
                lastLogin: new Date()
            }
        }),

        // Managers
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

        // Cashiers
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

        // Regular users (10)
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
                verified: false, // Unverified user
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
                verified: false, // Unverified user
                points: 0,
                birthday: '2002-10-05',
                lastLogin: null
            }
        })
    ]);

    console.log(`✅ Created ${users.length} users\n`);

    // ===== 2. Create promotions (8) =====
    console.log('🎁 Creating promotions...');

    const promotions = await Promise.all([
        prisma.promotion.create({
            data: {
                name: '🎉 New Student Welcome Bonus',
                description: 'Get 50 points immediately on your first purchase of $10 or more! Welcome to the CSSU family',
                type: 'onetime',
                startTime: new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000),
                endTime: new Date(now.getTime() + 60 * 24 * 60 * 60 * 1000),
                minSpending: 10,
                points: 50
            }
        }),
        prisma.promotion.create({
            data: {
                name: '⚡ Double Points Week',
                description: 'All purchases this week enjoy double points! Get 1 extra point for every $1 spent',
                type: 'automatic',
                startTime: new Date(now.getTime() - 5 * 24 * 60 * 60 * 1000),
                endTime: new Date(now.getTime() + 2 * 24 * 60 * 60 * 1000),
                minSpending: 5,
                rate: 0.01 // 1 extra point per $1
            }
        }),
        prisma.promotion.create({
            data: {
                name: '🌟 Weekend Special',
                description: 'Spend $20 or more on weekends and get 100 points! Come to CSSU on weekends for great deals',
                type: 'automatic',
                startTime: new Date(now.getTime() - 3 * 24 * 60 * 60 * 1000),
                endTime: new Date(now.getTime() + 4 * 24 * 60 * 60 * 1000),
                minSpending: 20,
                points: 100
            }
        }),
        prisma.promotion.create({
            data: {
                name: '💰 Big Purchase Reward',
                description: 'Spend $50 or more in a single purchase and get 200 points! One-time offer, first come first served',
                type: 'onetime',
                startTime: new Date(now.getTime() - 15 * 24 * 60 * 60 * 1000),
                endTime: new Date(now.getTime() + 45 * 24 * 60 * 60 * 1000),
                minSpending: 50,
                points: 200
            }
        }),
        prisma.promotion.create({
            data: {
                name: '🎊 Festival Celebration',
                description: 'Special holiday event! Get 2 extra points for every $1 spent, crazy points season',
                type: 'automatic',
                startTime: new Date(now.getTime() - 1 * 24 * 60 * 60 * 1000),
                endTime: new Date(now.getTime() + 20 * 24 * 60 * 60 * 1000),
                minSpending: 15,
                rate: 0.02
            }
        }),
        prisma.promotion.create({
            data: {
                name: '🍂 Fall Special',
                description: 'Fall exclusive! Spend $30 or more and get 150 points',
                type: 'automatic',
                startTime: new Date(now.getTime() - 10 * 24 * 60 * 60 * 1000),
                endTime: new Date(now.getTime() + 20 * 24 * 60 * 60 * 1000),
                minSpending: 30,
                points: 150
            }
        }),
        prisma.promotion.create({
            data: {
                name: '🎓 Midterm Study Boost',
                description: 'Special midterm promotion! Spend $25 or more in a single purchase and get 120 points, boost your studies',
                type: 'onetime',
                startTime: new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000),
                endTime: new Date(now.getTime() + 14 * 24 * 60 * 60 * 1000),
                minSpending: 25,
                points: 120
            }
        }),
        prisma.promotion.create({
            data: {
                name: '📚 [Expired] Back to School Promotion',
                description: 'This is an expired promotion',
                type: 'automatic',
                startTime: new Date(now.getTime() - 60 * 24 * 60 * 60 * 1000),
                endTime: new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000),
                minSpending: 10,
                points: 30
            }
        })
    ]);

    console.log(`✅ Created ${promotions.length} promotions\n`);

    // ===== 3. Create events (8) =====
    console.log('🎪 Creating events...');

    const events = await Promise.all([
        prisma.event.create({
            data: {
                name: '🎉 CSSU Fall Welcome Event',
                description: 'Welcome all new students to join the Computer Science Student Union! Free pizza, drinks, and exciting games on site. Come meet new friends and learn about CSSU activities and resources!',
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
                name: '💻 Web Development Tech Talk',
                description: 'Senior engineers share modern web development tech stack: React, Node.js, PostgreSQL. Perfect for students who want to improve their full-stack development skills. Includes live demos and Q&A session.',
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
                name: '🏆 24-Hour Hackathon',
                description: 'Challenge your limits! 24-hour non-stop programming challenge with great prizes. Free meals, energy drinks, and rest areas provided. Team up or go solo!',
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
                name: '📝 Resume Workshop',
                description: 'Essential for career development! Professional HR and senior interviewers will guide you step-by-step to create the perfect resume. One-on-one resume review, mock interviews, LinkedIn optimization tips.',
                location: 'Bahen Centre BA 1190',
                startTime: new Date(now.getTime() + 10 * 24 * 60 * 60 * 1000),
                endTime: new Date(now.getTime() + 10 * 24 * 60 * 60 * 1000 + 2.5 * 60 * 60 * 1000),
                capacity: null, // No capacity limit
                pointsAllocated: 1500,
                pointsRemain: 1500,
                pointsAwarded: 0,
                published: true
            }
        }),
        prisma.event.create({
            data: {
                name: '🎮 Game Night',
                description: 'Relax and unwind! Play various board games and video games. Switch, PS5, board games all available. Free snacks and drinks, bring your friends!',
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
                name: '📚 CSC309 Final Review Session',
                description: 'Final exam sprint! High-scoring seniors will help you review key concepts and share exam tips. Past exam papers and study materials provided.',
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
                name: '🤖 AI/ML Seminar',
                description: 'Explore the latest trends in artificial intelligence and machine learning. Guest speakers, tech demos, networking opportunities. Perfect for all students interested in AI.',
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
                name: '🔒 [Unpublished] Mystery Event in Planning',
                description: 'Stay tuned! A super special event is being planned...',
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

    console.log(`✅ Created ${events.length} events\n`);

    // ===== 4. Add event organizers and participants =====
    console.log('🎯 Configuring event organizers and participants...');

    // Add organizers
    await prisma.eventOrganizer.createMany({
        data: [
            { eventId: events[0].id, userId: users[1].id }, // Alex manages welcome event
            { eventId: events[1].id, userId: users[1].id }, // Alex manages tech talk
            { eventId: events[2].id, userId: users[2].id }, // Emma manages hackathon
            { eventId: events[3].id, userId: users[2].id }, // Emma manages resume workshop
        ]
    });

    // Add participants (for some events)
    const eventGuests = [];
    // Welcome event participants
    for (let i = 5; i < 13; i++) {
        eventGuests.push({ eventId: events[0].id, userId: users[i].id });
    }
    // Game night participants
    for (let i = 5; i < 10; i++) {
        eventGuests.push({ eventId: events[4].id, userId: users[i].id });
    }

    await prisma.eventGuest.createMany({ data: eventGuests });

    console.log(`✅ Configuration complete\n`);

    // ===== 5. Create transactions (40+) =====
    console.log('💰 Creating transaction history...');

    let transactionCount = 0;

    // Purchase transactions (12)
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
        let earned = Math.round(p.spent / 0.25); // Base points
        const appliedPromos = [];

        // Apply promotions
        for (const promoIdx of p.promoIds) {
            const promo = promotions[promoIdx];
            appliedPromos.push(promo.id);

            if (promo.rate) {
                earned += Math.round(p.spent * promo.rate * 100);
            }
            if (promo.points) {
                earned += promo.points;
            }

            // Record one-time promotion usage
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
                remark: `Purchase - ${appliedPromos.length > 0 ? 'Promotion applied' : 'No promotion'}`,
                createdBy: users[p.cashier].utorid,
                createdAt: new Date(now.getTime() - p.days * 24 * 60 * 60 * 1000)
            }
        });
        transactionCount++;
    }

    // Redemption transactions (8: 5 processed, 3 pending)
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
                remark: r.processed ? 'Redemption completed' : 'Pending processing',
                createdBy: users[r.userId].utorid,
                createdAt: new Date(now.getTime() - r.days * 24 * 60 * 60 * 1000)
            }
        });
        transactionCount++;
    }

    // Transfer transactions (10 = 5 transfers x 2)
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

        // Sender transaction
        await prisma.transaction.create({
            data: {
                userId: sender.id,
                type: 'transfer',
                amount: -t.amount,
                relatedId: receiver.id,
                promotionIds: '[]',
                remark: `Transfer to ${receiver.name}`,
                createdBy: sender.utorid,
                createdAt: txDate
            }
        });

        // Receiver transaction
        await prisma.transaction.create({
            data: {
                userId: receiver.id,
                type: 'transfer',
                amount: t.amount,
                relatedId: sender.id,
                promotionIds: '[]',
                remark: `Transfer from ${sender.name}`,
                createdBy: sender.utorid,
                createdAt: txDate
            }
        });
        transactionCount += 2;
    }

    // Event transactions (10)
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
                remark: `Reward for attending event "${events[e.eventId].name}"`,
                createdBy: users[e.by].utorid,
                createdAt: new Date(now.getTime() - e.days * 24 * 60 * 60 * 1000)
            }
        });
        transactionCount++;
    }

    // Adjustment transactions (6)
    const adjustments = [
        { userId: 6, amount: 25, relatedId: 1, days: 11, reason: 'Promotion points refund' },
        { userId: 7, amount: -30, relatedId: 3, days: 9, reason: 'Error transaction reversal' },
        { userId: 9, amount: 40, relatedId: 5, days: 7, reason: 'System failure compensation' },
        { userId: 11, amount: -15, relatedId: 7, days: 4, reason: 'Duplicate transaction deduction' },
        { userId: 5, amount: 50, relatedId: 9, days: 2, reason: 'Special event reward' },
        { userId: 8, amount: 20, relatedId: 12, days: 1, reason: 'Customer service compensation' },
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
                createdBy: users[1].utorid, // Manager operation
                createdAt: new Date(now.getTime() - a.days * 24 * 60 * 60 * 1000)
            }
        });
        transactionCount++;
    }

    console.log(`✅ Created ${transactionCount} transactions\n`);

    // ===== 6. Output test account information =====
    console.log('═══════════════════════════════════════════════════');
    console.log('🎉 Data seeding complete!\n');
    console.log('📝 Test account information (all passwords: Password123!):\n');
    console.log('👑 Superuser:');
    console.log('   - admin001 (Dr. Sarah Chen) - 2500 points');
    console.log('\n👔 Managers:');
    console.log('   - manager1 (Alex Rivera) - 1800 points');
    console.log('   - manager2 (Emma Thompson) - 1650 points');
    console.log('\n💼 Cashiers:');
    console.log('   - cashier1 (Mike Johnson) - 850 points');
    console.log('   - cashier2 (Lisa Wang) - 920 points');
    console.log('\n👥 Regular Users:');
    console.log('   - alice001 (Alice Zhang) - 1250 points ✅');
    console.log('   - bob0002 (Bob Smith) - 980 points ✅');
    console.log('   - carol03 (Carol Martinez) - 1420 points ✅');
    console.log('   - david04 (David Kim) - 760 points ✅');
    console.log('   - emily05 (Emily Brown) - 1580 points ✅');
    console.log('   - frank06 (Frank Liu) - 640 points ✅');
    console.log('   - grace07 (Grace Park) - 890 points ✅');
    console.log('   - henry08 (Henry Chen) - 1120 points ✅');
    console.log('   - iris009 (Iris Patel) - 320 points ❌ Unverified');
    console.log('   - jack010 (Jack Wilson) - 0 points ❌ Unverified');
    console.log('\n📊 Statistics:');
    console.log(`   - Total users: ${users.length}`);
    console.log(`   - Total promotions: ${promotions.length} (${promotions.filter(p => p.endTime > now).length} active)`);
    console.log(`   - Total events: ${events.length} (${events.filter(e => e.published).length} published)`);
    console.log(`   - Total transactions: ${transactionCount}+`);
    console.log('═══════════════════════════════════════════════════\n');
}

main()
    .catch((e) => {
        console.error('❌ Error:', e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
