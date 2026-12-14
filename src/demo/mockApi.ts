import { ApiError } from '../utils/errors';
import type { FieldOption, FormValues } from '../schema/types';

/** 虚构的演示数据，不含任何真实企业与个人信息。 */
export const SKILL_OPTIONS: FieldOption[] = [
  { label: '产业资源对接', value: 'resource' },
  { label: '园区招商', value: 'leasing' },
  { label: '活动策划', value: 'events' },
  { label: '政策申报', value: 'policy' },
  { label: '品牌传播', value: 'brand' },
  { label: '数字化咨询', value: 'digital' },
];

/** 带搜索的异步选项加载器：模拟 120ms 服务端往返。 */
export function loadSkillOptions(keyword: string): Promise<FieldOption[]> {
  const normalized = keyword.trim().toLowerCase();
  return new Promise((resolve) => {
    setTimeout(() => {
      resolve(
        SKILL_OPTIONS.filter(
          (option) =>
            normalized === '' || String(option.label).toLowerCase().includes(normalized),
        ),
      );
    }, 120);
  });
}

export interface SubmitReceipt {
  memberNo: string;
  receivedAt: string;
}

/**
 * 模拟后端提交接口：
 * - 手机号填写 13800138000 时返回 422（FastAPI 风格的 detail.loc）；
 * - 企业名称包含「演示冲突」时返回 422（字段映射风格的 errors）。
 */
export function submitMemberRegistration(values: FormValues): Promise<SubmitReceipt> {
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      const phone = typeof values.contactPhone === 'string' ? values.contactPhone : '';
      const company = typeof values.companyName === 'string' ? values.companyName : '';
      if (phone === '13800138000') {
        reject(
          new ApiError(422, {
            detail: [{ loc: ['body', 'contactPhone'], msg: '该手机号已被其他会员占用', type: 'value_error' }],
          }),
        );
        return;
      }
      if (company.includes('演示冲突')) {
        reject(new ApiError(422, { errors: { companyName: '该企业名称已存在，请改用其他名称' } }));
        return;
      }
      resolve({ memberNo: 'M-' + Date.now().toString(36).toUpperCase(), receivedAt: new Date().toISOString() });
    }, 600);
  });
}
