// ============================================
// 简单测试 - 验证测试框架配置
// ============================================

describe('Test Framework', () => {
  it('should run tests correctly', () => {
    expect(1 + 1).toBe(2);
  });

  it('should handle async tests', async () => {
    const result = await Promise.resolve('success');
    expect(result).toBe('success');
  });

  it('should handle object comparisons', () => {
    const obj = { name: 'test', value: 123 };
    expect(obj).toEqual({ name: 'test', value: 123 });
  });
});