export default defineEventHandler(async () => {
  return prisma.news.findMany();
});
