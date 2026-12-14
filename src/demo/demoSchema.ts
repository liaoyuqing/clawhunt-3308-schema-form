import type { FieldOption, FormSchema, FormValues } from '../schema/types';
import { loadSkillOptions } from './mockApi';

const memberTypeOptions: FieldOption[] = [
  { label: '企业会员', value: 'enterprise' },
  { label: '个人会员', value: 'personal' },
];

const levelOptions: FieldOption[] = [
  { label: '金卡', value: 'gold' },
  { label: '银卡', value: 'silver' },
  { label: '标准', value: 'standard' },
];

const regionOptions: FieldOption[] = [
  {
    label: '华东',
    value: 'east',
    children: [
      { label: '上海', value: 'shanghai' },
      { label: '杭州', value: 'hangzhou' },
    ],
  },
  {
    label: '华南',
    value: 'south',
    children: [
      { label: '深圳', value: 'shenzhen' },
      { label: '广州', value: 'guangzhou' },
    ],
  },
];

const tagOptions: FieldOption[] = [
  { label: '重点招商', value: 'key' },
  { label: '产业联盟', value: 'alliance' },
  { label: '年度合作', value: 'annual' },
];

const channelOptions: FieldOption[] = [
  { label: '官网', value: 'website' },
  { label: '线下活动', value: 'event' },
  { label: '合作伙伴推荐', value: 'partner' },
];

export const demoSchema: FormSchema = {
  columns: 2,
  sections: [
    {
      title: '会员基本信息',
      description: '企业与个人二选一，企业会员需要补充企业名称与统一社会信用代码。',
      fields: ['memberType', 'companyName', 'nickname', 'creditCode', 'contactPhone', 'region', 'joinDate'],
    },
    {
      title: '合作条款',
      description: '金额按元录入，提交时换算为整数分；个人会员不占用工位。',
      fields: ['level', 'seats', 'annualFee', 'servicePeriod', 'active', 'needInvoice', 'invoiceTitle'],
    },
    {
      title: '资料补充',
      fields: ['tags', 'channels', 'skill', 'attachment', 'intro'],
    },
  ],
  fields: [
    {
      name: 'memberType',
      label: '会员类型',
      type: 'radio',
      required: true,
      options: memberTypeOptions,
      defaultValue: 'enterprise',
    },
    {
      name: 'companyName',
      label: '企业名称',
      type: 'input',
      required: true,
      span: 1,
      visibleWhen: (values: FormValues) => values.memberType === 'enterprise',
      requiredMessage: '请填写企业名称',
    },
    {
      name: 'nickname',
      label: '会员昵称',
      type: 'input',
      required: true,
      visibleWhen: (values: FormValues) => values.memberType === 'personal',
    },
    {
      name: 'creditCode',
      label: '统一社会信用代码',
      type: 'input',
      required: true,
      pattern: '^[0-9A-Z]{18}$',
      patternMessage: '需为 18 位大写字母或数字',
      visibleWhen: (values: FormValues) => values.memberType === 'enterprise',
    },
    {
      name: 'contactPhone',
      label: '联系人手机号',
      type: 'phone',
      required: true,
      help: '失焦后自动格式化为 3-4-4 展示，提交值为 11 位数字',
    },
    {
      name: 'region',
      label: '所属区域',
      type: 'cascader',
      required: true,
      options: regionOptions,
    },
    {
      name: 'joinDate',
      label: '入会日期',
      type: 'date',
      required: true,
    },
    {
      name: 'level',
      label: '会员等级',
      type: 'select',
      required: true,
      options: levelOptions,
      defaultValue: 'gold',
    },
    {
      name: 'seats',
      label: '工位数',
      type: 'number',
      min: 1,
      max: 500,
      defaultValue: 10,
      disabledWhen: (values: FormValues) => values.memberType === 'personal',
    },
    {
      name: 'annualFee',
      label: '年度会费',
      type: 'money',
      required: true,
      min: 0,
      help: '按元输入，提交值为整数分',
    },
    {
      name: 'servicePeriod',
      label: '服务周期',
      type: 'dateRange',
    },
    {
      name: 'active',
      label: '启用账号',
      type: 'switch',
      defaultValue: true,
    },
    {
      name: 'needInvoice',
      label: '需要开票',
      type: 'switch',
      defaultValue: false,
    },
    {
      name: 'invoiceTitle',
      label: '发票抬头',
      type: 'input',
      required: true,
      max: 40,
      visibleWhen: (values: FormValues) => values.needInvoice === true,
    },
    {
      name: 'tags',
      label: '会员标签',
      type: 'multiSelect',
      options: tagOptions,
    },
    {
      name: 'channels',
      label: '来源渠道',
      type: 'checkbox',
      options: channelOptions,
    },
    {
      name: 'skill',
      label: '可提供资源',
      type: 'select',
      loadOptions: loadSkillOptions,
      help: '输入关键词异步筛选选项',
    },
    {
      name: 'attachment',
      label: '会员协议附件',
      type: 'upload',
      accept: '.pdf,image/*',
      maxSizeMB: 2,
      help: '支持 PDF 或图片，单个文件不超过 2 MB',
    },
    {
      name: 'intro',
      label: '会员简介',
      type: 'textarea',
      max: 200,
      span: 2,
    },
  ],
};

export const demoInitialValues: FormValues = {
  memberType: 'enterprise',
  active: true,
  needInvoice: false,
  level: 'gold',
  seats: 10,
  joinDate: '2026-01-05',
  tags: ['annual'],
  channels: ['website'],
};
