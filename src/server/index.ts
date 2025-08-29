import { publicProcedure, router } from './trpc';

export const appRouter = router({
  // Add your routers here
  greeting: publicProcedure.query(() => 'hello from tRPC!'),
});

// export type definition of API
export type AppRouter = typeof appRouter;