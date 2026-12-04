import { Composer } from 'grammy';
import type { BotContext } from '../context';
import { replyingTo } from '../telegram';
import { answersOf } from './answer-store';
import { menuScreen } from './pool-menu';
import { menuFor } from './pool-menu-data';
import { openPoolsText } from './pool-messages';
import { lineupOf } from './pool-rules';
import { openPools } from './pool-store';

/** `/pool` posts the menu that builds a pool; `/pools` lists the open ones. */
export const pooling = new Composer<BotContext>();

pooling.command('pool', async (ctx) => {
	const author = ctx.from;
	if (!author || ctx.room.stale) return;
	const { text, keyboard } = menuScreen(menuFor(author.id), ctx.room.clock());
	// Nothing has committed yet, so a failed reply is the failure policy's to judge.
	await ctx.reply(text, { ...replyingTo(ctx.msg.message_id), reply_markup: keyboard });
});

pooling.command('pools', async (ctx) => {
	if (ctx.room.stale) return;
	const listed = ctx.room.read((sql) =>
		openPools(sql).map((pool) => {
			const { players, bench } = lineupOf(pool.size, answersOf(sql, pool.id), []);
			return { pool, players: players.length, bench: bench.length };
		}),
	);
	const text = openPoolsText(listed, ctx.room.chatId, ctx.room.clock());
	await ctx.reply(text, replyingTo(ctx.msg.message_id));
});
