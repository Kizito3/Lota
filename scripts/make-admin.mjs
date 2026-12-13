// Makes an existing user a super admin, who can write and publish blog posts.
// Run with `npm run make-admin -- someone@example.com` after that person has signed up.
// Add --remove to take the access away again.
import pg from "pg";

for (const file of [".env.local", ".env"]) {
  try {
    process.loadEnvFile(file);
  } catch {
    // Missing file: fall back to the process environment.
  }
}

const args = process.argv.slice(2);
const remove = args.includes("--remove");
const email = args.find((arg) => !arg.startsWith("--"))?.trim().toLowerCase();
if (!email) throw new Error("Usage: npm run make-admin -- <email> [--remove]");

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) throw new Error("DATABASE_URL is not set");

const client = new pg.Client({ connectionString: databaseUrl });
await client.connect();

try {
  const { rows } = await client.query(`select id from neon_auth."user" where lower(email) = $1`, [email]);
  const user = rows[0];
  if (!user) throw new Error(`No user with the email ${email}. They need to sign up first.`);

  if (remove) {
    await client.query(`delete from platform_admins where user_id = $1`, [user.id]);
    console.info(`${email} is no longer a super admin.`);
  } else {
    await client.query(
      `insert into platform_admins (user_id) values ($1) on conflict do nothing`,
      [user.id],
    );
    console.info(`${email} is now a super admin. They can open /admin/blog.`);
  }
} finally {
  await client.end();
}
