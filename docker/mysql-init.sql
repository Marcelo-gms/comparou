-- Permite ao Prisma Migrate criar o banco "shadow" em desenvolvimento.
GRANT ALL PRIVILEGES ON *.* TO 'offers'@'%';
FLUSH PRIVILEGES;
