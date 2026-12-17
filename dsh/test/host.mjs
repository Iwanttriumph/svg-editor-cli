// Mount this probe in a dedicated test profile only.
export const name = 'verify-svg-inspector';
export const inject = ['tools'];
export function apply(ctx) {
  let attempts = 0;
  const timer = setInterval(async () => {
    const tool = ctx.tools.get('svg_inspect');
    if (!tool && ++attempts < 80) return;
    clearInterval(timer);
    if (!tool) throw new Error('svg_inspect not registered');
    for (const path of ['examples/flowchart-box.svg', 'dsh/examples/broken.svg','dsh/examples/truncated.svg']) {
      const report = await tool.execute({path}, {});
      console.log('SVG_RESULT', JSON.stringify({path,report}));
    }
  }, 100);
  ctx.on('dispose', () => clearInterval(timer));
}
