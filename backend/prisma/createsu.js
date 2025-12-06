/*
 * Complete this script so that it is able to add a superuser to the database
 * Usage example: 
 *   node prisma/createsu.js clive123 clive.su@mail.utoronto.ca SuperUser123!
 */
'use strict';

const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcrypt');

const prisma = new PrismaClient();

async function main() {
    const utorid = process.argv[2];
    const email = process.argv[3];
    const password = process.argv[4];

    if (!utorid || !email || !password) {
        console.error('Usage: node prisma/createsu.js <utorid> <email> <password>');
        process.exit(1);
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    try {
        const user = await prisma.user.create({
            data: {
                utorid,
                email,
                password: hashedPassword,
                name: 'Superuser',
                role: 'superuser',
                verified: true,
            },
        });
        console.log('Superuser created successfully:', { id: user.id, utorid: user.utorid, email: user.email });
    } catch (error) {
        console.error('Error creating superuser:', error.message);
        process.exit(1);
    } finally {
        await prisma.$disconnect();
    }
}

main();
