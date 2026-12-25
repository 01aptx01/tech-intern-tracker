'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import type { z } from 'zod';
import { Badge } from '@/frontend/components/ui/badge';
import { Button } from '@/frontend/components/ui/button';
import { Icon } from '@/frontend/components/ui/icon';
import {
  FormField,
  SelectInput,
  TextareaInput,
  TextInput,
} from '@/frontend/components/ui/input';
import { useDocumentScrollLock } from '@/frontend/hooks/use-document-scroll-lock';
import { splitTags } from '@/shared/companies/normalize';
import { announcementWarnings } from '@/shared/companies/analytics';
import { companyInputSchema } from '@/shared/companies/schema';
import {
  announcementStatuses,
  evidenceLevels,
  interviewResultValues,
  userStatusValues,
  type CompanyInput,
  type CompanyRecord,
} from '@/shared/types/company';

export interface CompanyFormProps {
  record: CompanyRecord | null;
  initialValues: CompanyInput;
  busy: boolean;
  serverError: string | null;
  locked: boolean;
  mutationsDisabled: boolean;
  onSubmit: (value: CompanyInput) => Promise<void>;
  onAutoSave?: (value: CompanyInput) => Promise<boolean>;
  autoSavePaused?: boolean;
  onDelete: (confirmationName: string) => Promise<void>;
  onDraftChange: (value: CompanyInput) => void;
  onClose: () => void;
}

type FormInput = z.input<typeof companyInputSchema>;

const AUTO_SAVE_IDLE_MS = 2_000;
const AUTO_SAVE_MAX_WAIT_MS = 15_000;

export function CompanyForm({
  record,
  initialValues,
  busy,
  serverError,
  locked,
  mutationsDisabled,
  onSubmit,
  onAutoSave,
  autoSavePaused = false,
  onDelete,
  onDraftChange,
  onClose,
}: CompanyFormProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const errorRef = useRef<HTMLDivElement>(null);
  const savingAutomatically = useRef(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [confirmationName, setConfirmationName] = useState('');
  const [showMoreFields, setShowMoreFields] = useState(false);
  const [techRolesText, setTechRolesText] = useState(() =>
    initialValues.techRoles.join('; '),
  );

  const [savedDraft, setSavedDraft] = useState(() => {
    if (!onAutoSave) return null;
    const result = companyInputSchema.safeParse(initialValues);
    return result.success ? JSON.stringify(result.data) : null;
  });
  const [failedDraft, setFailedDraft] = useState<string | null>(null);

  useDocumentScrollLock(true);

  const {
    register,
    handleSubmit,
    formState: { errors, isDirty },
    watch,
    setValue,
  } = useForm<FormInput, unknown, CompanyInput>({
    resolver: zodResolver(companyInputSchema),
    defaultValues: initialValues,
    mode: 'onBlur',
  });

  const autoSaveEnabled = Boolean(onAutoSave);
  const draft = autoSaveEnabled ? companyInputSchema.safeParse(watch()) : null;
  const draftKey = draft?.success ? JSON.stringify(draft.data) : null;
  const hasUnsavedChanges = onAutoSave
    ? draftKey !== null
      ? draftKey !== savedDraft
      : isDirty || savedDraft !== null
    : isDirty;
  const autoSaveBlocked = locked || mutationsDisabled || autoSavePaused;
  const saveFailed = failedDraft !== null && draftKey === failedDraft;
  const submitDisabled = busy || locked || mutationsDisabled;
  const canAutoSave =
    autoSaveEnabled &&
    hasUnsavedChanges &&
    draftKey !== null &&
    !saveFailed &&
    !busy &&
    !showDeleteConfirm &&
    !autoSaveBlocked;

  const saveAutomatically = useEffectEvent(async () => {
    if (
      !canAutoSave ||
      !onAutoSave ||
      !draft?.success ||
      savingAutomatically.current
    )
      return;
    savingAutomatically.current = true;
    try {
      if (await onAutoSave(draft.data)) {
        setSavedDraft(draftKey);
        setFailedDraft(null);
      } else {
        setFailedDraft(draftKey);
      }
    } finally {
      savingAutomatically.current = false;
    }
  });

  useEffect(() => {
    if (!canAutoSave) return;
    const timer = window.setTimeout(
      () => void saveAutomatically(),
      AUTO_SAVE_IDLE_MS,
    );
    return () => window.clearTimeout(timer);
  }, [canAutoSave, draftKey]);

  useEffect(() => {
    if (!canAutoSave) return;
    const timer = window.setTimeout(
      () => void saveAutomatically(),
      AUTO_SAVE_MAX_WAIT_MS,
    );
    return () => window.clearTimeout(timer);
  }, [canAutoSave]);

  useEffect(() => {
    if (!autoSaveEnabled || !hasUnsavedChanges) return;
    const warnBeforeLeaving = (event: BeforeUnloadEvent) => {
      event.preventDefault();
    };
    window.addEventListener('beforeunload', warnBeforeLeaving);
    return () => window.removeEventListener('beforeunload', warnBeforeLeaving);
  }, [autoSaveEnabled, hasUnsavedChanges]);

  useEffect(() => {
    if (!saveFailed) return;
    const retryWhenOnline = () => setFailedDraft(null);
    window.addEventListener('online', retryWhenOnline);
    return () => window.removeEventListener('online', retryWhenOnline);
  }, [saveFailed]);

  const saveAndClose = (value: CompanyInput) => {
    if (onAutoSave && JSON.stringify(value) === savedDraft) {
      onClose();
      return;
    }
    return onSubmit(value);
  };

  const attemptClose = () => {
    if (busy || savingAutomatically.current) return;
    if (canAutoSave) {
      void handleSubmit(saveAndClose)();
      return;
    }
    if (
      !hasUnsavedChanges ||
      window.confirm('ละทิ้งข้อมูลที่ยังไม่ได้บันทึกหรือไม่?')
    ) {
      onClose();
    }
  };

  useEffect(() => {
    if (serverError) errorRef.current?.focus();
  }, [serverError]);

  useEffect(() => {
    const subscription = watch((value) => onDraftChange(value as CompanyInput));
    return () => subscription.unsubscribe();
  }, [onDraftChange, watch]);

  useEffect(() => {
    const dialog = dialogRef.current;
    const returnFocus =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    if (!dialog) return;
    if (!dialog.open) dialog.showModal();
    dialog
      .querySelector<HTMLElement>(
        'input:not([type="hidden"]), select, textarea',
      )
      ?.focus();

    return () => {
      if (dialog.open) dialog.close();
      if (returnFocus?.isConnected) returnFocus.focus();
    };
  }, []);

  const openPrograms = watch('openPrograms') ?? [];
  const programTypes = watch('programTypes') ?? [];
  const phone = watch('phone');
  const email = watch('email');
  const rawApplicationUrl = watch('applicationUrl');
  const applicationUrl =
    typeof rawApplicationUrl === 'string' ? rawApplicationUrl.trim() : '';

  const isEditing = Boolean(record);
  const titleText = record ? record.companyName : 'เพิ่มบริษัทใหม่';
  const autoSaveStatus = busy
    ? 'กำลังบันทึก…'
    : hasUnsavedChanges
      ? autoSaveBlocked || saveFailed
        ? 'มีการแก้ไขที่ยังไม่ได้บันทึก'
        : draftKey === null
          ? 'กรอกข้อมูลให้ถูกต้องเพื่อบันทึกอัตโนมัติ'
          : 'รอบันทึกอัตโนมัติ…'
      : savedDraft
        ? 'บันทึกและซิงก์ข้อมูลแล้ว'
        : 'เปิดการบันทึกอัตโนมัติ';

  return (
    <dialog
      ref={dialogRef}
      className="stitch-dialog company-editor"
      aria-modal="true"
      aria-labelledby="company-form-title"
      onCancel={(event) => {
        event.preventDefault();
        attemptClose();
      }}
    >
      <div className="relative w-full h-full flex items-end md:items-center justify-center md:p-6">
        <button
          type="button"
          tabIndex={-1}
          aria-label="ปิดหน้าต่าง"
          onClick={attemptClose}
          className="motion-scrim fixed inset-0 bg-text-primary/25 dark:bg-canvas/75 cursor-default border-0 p-0"
        />

        <div className="relative z-10 animate-modal-enter w-full md:max-w-[780px] h-full md:h-auto md:max-h-[90vh] bg-canvas md:bg-surface md:rounded-[20px] md:border border-border md:shadow-2xl flex flex-col overflow-hidden">
          {/* Header matching FigCraft AddModal / EditModal */}
          <header className="px-5 py-4 md:px-7 md:pt-6 md:pb-5 border-b border-border bg-surface flex flex-col gap-3 shrink-0">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <button
                  type="button"
                  aria-label="ย้อนกลับ"
                  onClick={attemptClose}
                  className="inline-flex md:hidden items-center justify-center w-10 h-10 rounded-[10px] text-text-primary hover:bg-surface-subtle cursor-pointer shrink-0 -ml-2"
                >
                  <Icon name="arrow_back" size={22} />
                </button>
                <Badge
                  tone={isEditing ? 'warning' : 'success'}
                  className="uppercase tracking-wider text-[11px]"
                >
                  {isEditing
                    ? hasUnsavedChanges
                      ? 'EDIT MODE · UNSAVED CHANGES'
                      : 'EDIT MODE'
                    : 'CREATE NEW COMPANY'}
                </Badge>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                {record?.applicationUrl &&
                  /^https?:\/\//i.test(record.applicationUrl) && (
                    <a
                      href={record.applicationUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label="เปิดหน้าสมัครงาน"
                      title="เปิดหน้าสมัครงาน"
                      className="hidden md:inline-flex items-center justify-center w-9 h-9 rounded-[10px] border border-border text-text-secondary hover:bg-surface-subtle"
                    >
                      <Icon name="open_in_new" size={18} />
                    </a>
                  )}
                <button
                  type="button"
                  aria-label="ปิดหน้าต่าง"
                  onClick={attemptClose}
                  className="hidden md:inline-flex items-center justify-center w-9 h-9 rounded-[10px] border border-border text-text-secondary hover:bg-surface-subtle hover:text-text-primary cursor-pointer transition-colors duration-state-change"
                >
                  <Icon name="close" size={18} />
                </button>
              </div>
            </div>

            <div className="flex flex-col gap-0.5 min-w-0">
              <h1
                id="company-form-title"
                className="font-headline text-[20px] md:text-[24px] leading-[28px] md:leading-[32px] font-semibold text-text-primary truncate"
              >
                {titleText}
              </h1>
              <span className="font-label text-label-sm text-text-secondary">
                {isEditing
                  ? 'แก้ไขรายละเอียดประกาศ วันสำคัญ และบันทึกส่วนตัว'
                  : 'กรอกรายละเอียดแล้วบันทึกเพื่อซิงก์กับแหล่งข้อมูลที่เชื่อมต่อ'}
              </span>
            </div>
          </header>

          {/* Form Body */}
          <form
            id="company-drawer-form"
            onSubmit={handleSubmit(onAutoSave ? saveAndClose : onSubmit)}
            className="flex-1 flex flex-col min-h-0"
          >
            <div className="flex-1 overflow-y-auto px-5 py-5 md:px-7 md:py-6 flex flex-col gap-6">
              {serverError && (
                <div
                  ref={errorRef}
                  tabIndex={-1}
                  role="alert"
                  className="p-3.5 rounded-[10px] bg-status-error-bg border border-danger/30 text-on-status-error-bg font-label text-label-md"
                >
                  {serverError}
                </div>
              )}

              {/* Primary Info Grid */}
              <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField
                  label="ชื่อบริษัท"
                  required
                  error={errors.companyName?.message}
                  errorId="companyName-error"
                  className="md:col-span-2"
                >
                  <TextInput
                    {...register('companyName')}
                    required
                    placeholder="เช่น Bitkub, Krungsri Nimble, LMWN..."
                    hasError={Boolean(errors.companyName)}
                    aria-invalid={Boolean(errors.companyName)}
                    aria-describedby={
                      errors.companyName ? 'companyName-error' : undefined
                    }
                  />
                </FormField>

                <FormField
                  label="ตำแหน่ง / โครงการที่เปิดรับ"
                  hint="(คั่นด้วย ;)"
                  className="md:col-span-2"
                >
                  <TextInput
                    value={openPrograms.join('; ')}
                    onChange={(event) =>
                      setValue(
                        'openPrograms',
                        splitTags(event.target.value),
                        { shouldDirty: true },
                      )
                    }
                    placeholder="เช่น Software Engineer Intern (Backend)"
                  />
                </FormField>

                <FormField label="สายงาน" hint="(คั่นด้วย ;)">
                  <TextInput
                    value={techRolesText}
                    onChange={(event) => {
                      const text = event.target.value;
                      setTechRolesText(text);
                      setValue('techRoles', splitTags(text), {
                        shouldDirty: true,
                      });
                    }}
                    placeholder="เช่น Frontend; Backend"
                  />
                </FormField>

                <FormField label="สถานะประกาศ" required>
                  <SelectInput
                    required
                    {...register('announcementStatus')}
                    className="w-full"
                  >
                    {announcementStatuses.map((status) => (
                      <option key={status} value={status}>
                        {status}
                      </option>
                    ))}
                  </SelectInput>
                </FormField>

                <FormField label="สถานะการสมัคร">
                  <SelectInput
                    value={watch('userStatus') ?? ''}
                    onChange={(event) =>
                      setValue(
                        'userStatus',
                        (event.target.value ||
                          null) as CompanyInput['userStatus'],
                        { shouldDirty: true },
                      )
                    }
                    className="w-full"
                  >
                    <option value="">ยังไม่สมัคร</option>
                    {userStatusValues.map((status) => (
                      <option key={status} value={status}>
                        {status}
                      </option>
                    ))}
                  </SelectInput>
                </FormField>

                <FormField
                  label="กำหนดส่งใบสมัคร"
                  error={errors.applicationDeadline?.message}
                  errorId="applicationDeadline-error"
                >
                  <TextInput
                    type="date"
                    {...register('applicationDeadline')}
                    hasError={Boolean(errors.applicationDeadline)}
                    className="tabular-nums"
                  />
                </FormField>

                <FormField
                  label="จำนวนเบี้ยเลี้ยง (บาท)"
                  error={errors.allowanceAmount?.message}
                >
                  <TextInput
                    type="number"
                    inputMode="decimal"
                    min="0"
                    step="0.01"
                    {...register('allowanceAmount')}
                    hasError={Boolean(errors.allowanceAmount)}
                    placeholder="เช่น 800"
                  />
                </FormField>

                <FormField label="หน่วยเบี้ยเลี้ยง">
                  <SelectInput
                    {...register('allowanceUnit')}
                    className="w-full"
                  >
                    <option value="">ไม่ระบุ</option>
                    <option value="วัน">ต่อวัน</option>
                    <option value="เดือน">ต่อเดือน</option>
                    <option value="ชั่วโมง">ต่อชั่วโมง</option>
                    <option value="ครั้ง">ต่อครั้ง</option>
                  </SelectInput>
                </FormField>

                <FormField
                  label="งานถัดไป"
                  className="md:col-span-2"
                  hint="ใช้วันที่ติดตามเพื่อกำหนดวันทำ"
                >
                  <TextInput
                    {...register('nextAction')}
                    placeholder="เช่น ทบทวน System Design ก่อนสัมภาษณ์"
                  />
                </FormField>

                <FormField label="หมายเหตุส่วนตัว" className="md:col-span-2">
                  <TextareaInput
                    rows={3}
                    {...register('personalNotes')}
                    placeholder="บันทึกขั้นตอนการสมัคร นัดสัมภาษณ์ หรือโน้ตช่วยจำ..."
                  />
                </FormField>
              </section>

              {record && announcementWarnings(record).length > 0 && (
                <output className="rounded-[12px] border border-border bg-status-warning-bg p-3.5 text-on-status-warning-bg font-label text-label-sm">
                  ควรตรวจประกาศ: {announcementWarnings(record).join(' · ')} —
                  สถานะไม่เปลี่ยนอัตโนมัติ
                </output>
              )}

              {/* Expandable Metadata Section (preserves all Excel columns & tests) */}
              <section className="flex flex-col gap-3 pt-2 border-t border-border">
                <button
                  type="button"
                  onClick={() => setShowMoreFields((prev) => !prev)}
                  aria-expanded={showMoreFields}
                  className="flex items-center justify-between min-h-11 px-3 -mx-3 rounded-[10px] hover:bg-surface-subtle text-text-secondary font-label text-label-md cursor-pointer transition-colors duration-state-change"
                >
                  <span>
                    รายละเอียดเพิ่มเติม (ชื่อเต็ม วันสัมภาษณ์ การเดินทาง ลิงก์ และการติดต่อ)
                  </span>
                  <Icon
                    name={showMoreFields ? 'expand_less' : 'expand_more'}
                    size={20}
                  />
                </button>

                <div
                  className={
                    showMoreFields
                      ? 'motion-enter grid grid-cols-1 md:grid-cols-2 gap-4 pt-1'
                      : 'hidden'
                  }
                >
                  <FormField
                    label="ชื่อเต็ม / ชื่อจดทะเบียน"
                    className="md:col-span-2"
                  >
                    <TextInput {...register('fullCompanyName')} />
                  </FormField>

                  <FormField label="ธุรกิจ">
                    <TextInput {...register('business')} />
                  </FormField>

                  <FormField label="รูปแบบทำงาน">
                    <TextInput
                      {...register('workMode')}
                      placeholder="Hybrid / Remote / On-site"
                    />
                  </FormField>

                  <FormField label="ที่ตั้ง / สถานที่ฝึกในไทย">
                    <TextInput {...register('thailandLocation')} />
                  </FormField>

                  <FormField label="ระดับหลักฐาน" required>
                    <SelectInput
                      required
                      {...register('evidenceLevel')}
                      className="w-full"
                    >
                      {evidenceLevels.map((level) => (
                        <option key={level} value={level}>
                          ระดับ {level}
                        </option>
                      ))}
                    </SelectInput>
                  </FormField>

                  <FormField
                    label="ตำแหน่งที่สนใจ"
                    className="md:col-span-2"
                  >
                    <TextInput
                      {...register('interestedPositions')}
                      placeholder="เช่น Frontend Intern; Data Intern"
                    />
                  </FormField>

                  <FormField
                    label="ตำแหน่งที่สมัครแล้ว"
                    className="md:col-span-2"
                  >
                    <TextInput
                      {...register('appliedPositions')}
                      placeholder="เช่น Frontend Intern"
                    />
                  </FormField>

                  <FormField label="วันที่ส่งใบสมัคร">
                    <TextInput
                      type="date"
                      {...register('appliedAt')}
                      className="tabular-nums"
                    />
                  </FormField>

                  <FormField label="วันที่สัมภาษณ์">
                    <TextInput
                      type="date"
                      {...register('interviewAt')}
                      className="tabular-nums"
                    />
                  </FormField>

                  <FormField label="ผลสัมภาษณ์">
                    <SelectInput
                      {...register('interviewResult')}
                      className="w-full"
                    >
                      <option value="">ไม่ระบุ</option>
                      {interviewResultValues.map((result) => (
                        <option key={result} value={result}>
                          {result}
                        </option>
                      ))}
                    </SelectInput>
                  </FormField>

                  <FormField label="วันหมดเขตตอบรับ">
                    <TextInput
                      type="date"
                      {...register('offerDeadline')}
                      className="tabular-nums"
                    />
                  </FormField>

                  <FormField
                    label="รายละเอียดสัมภาษณ์"
                    className="md:col-span-2"
                  >
                    <TextInput
                      {...register('interviewDetails')}
                      placeholder="เวลา สถานที่ ลิงก์ หรือรอบสัมภาษณ์"
                    />
                  </FormField>

                  <FormField label="วันที่ติดต่อ">
                    <TextInput
                      type="date"
                      {...register('contactedAt')}
                      className="tabular-nums"
                    />
                  </FormField>

                  <FormField label="วันที่ติดตาม">
                    <TextInput
                      type="date"
                      {...register('followUpAt')}
                      className="tabular-nums"
                    />
                  </FormField>

                  <FormField
                    label="การเดินทาง / ความปลอดภัย"
                    className="md:col-span-2"
                  >
                    <TextareaInput
                      rows={2}
                      {...register('travelNotes')}
                      placeholder="เส้นทาง เวลาเดินทาง จุดต่อรถ หรือข้อควรระวัง"
                    />
                  </FormField>

                  <FormField
                    label="เบี้ยเลี้ยง / สวัสดิการ (รายละเอียด)"
                    className="md:col-span-2"
                  >
                    <TextareaInput
                      rows={2}
                      {...register('allowance')}
                      placeholder="เช่น คูปองอาหารกลางวัน ค่าเดินทาง หรือโบนัสโปรเจกต์"
                    />
                  </FormField>

                  <FormField
                    label="ช่วงเปิดรับสมัคร"
                    className="md:col-span-2"
                  >
                    <TextInput {...register('applicationWindow')} />
                  </FormField>

                  <FormField
                    label="ช่วงฝึกงาน / สหกิจ"
                    className="md:col-span-2"
                  >
                    <TextInput {...register('internshipPeriod')} />
                  </FormField>

                  <FormField
                    label="ประเภทโปรแกรม"
                    hint="(คั่นด้วย ;)"
                    className="md:col-span-2"
                  >
                    <TextInput
                      value={programTypes.join('; ')}
                      onChange={(event) =>
                        setValue(
                          'programTypes',
                          splitTags(event.target.value),
                          { shouldDirty: true },
                        )
                      }
                      placeholder="เช่น Internship; Co-op"
                    />
                  </FormField>

                  <FormField
                    label="ลิงก์สมัครงานหลัก"
                    error={errors.applicationUrl?.message}
                    className="md:col-span-2"
                  >
                    <div className="flex items-center gap-2">
                      <TextInput
                        type="url"
                        {...register('applicationUrl')}
                        placeholder="https://..."
                        hasError={Boolean(errors.applicationUrl)}
                      />
                      {applicationUrl &&
                        /^https?:\/\//i.test(applicationUrl) && (
                          <a
                            href={applicationUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label="เปิดลิงก์สมัคร"
                            className="inline-flex items-center justify-center w-11 h-11 rounded-[10px] border border-border bg-surface text-accent hover:bg-surface-subtle shrink-0"
                          >
                            <Icon name="open_in_new" size={18} />
                          </a>
                        )}
                    </div>
                  </FormField>

                  <FormField
                    label="ลิงก์ Job Description"
                    error={errors.jobDescriptionUrl?.message}
                    className="md:col-span-2"
                  >
                    <TextInput
                      type="url"
                      {...register('jobDescriptionUrl')}
                      placeholder="https://..."
                      hasError={Boolean(errors.jobDescriptionUrl)}
                    />
                  </FormField>

                  <FormField
                    label="ลิงก์หน้าเพจบริษัท"
                    error={errors.companyPageUrl?.message}
                    className="md:col-span-2"
                  >
                    <TextInput
                      type="url"
                      {...register('companyPageUrl')}
                      placeholder="https://..."
                      hasError={Boolean(errors.companyPageUrl)}
                    />
                  </FormField>

                  <FormField
                    label="เว็บไซต์บริษัท"
                    error={errors.companyWebsiteUrl?.message}
                    className="md:col-span-2"
                  >
                    <TextInput
                      type="url"
                      {...register('companyWebsiteUrl')}
                      placeholder="https://..."
                      hasError={Boolean(errors.companyWebsiteUrl)}
                    />
                  </FormField>

                  <FormField label="เบอร์โทร">
                    <TextInput
                      type="tel"
                      {...register('phone')}
                      placeholder="เบอร์โทรติดต่อ"
                    />
                  </FormField>

                  <FormField label="อีเมลติดต่อ">
                    <TextInput
                      type="text"
                      {...register('email')}
                      placeholder="อีเมลติดต่อ"
                    />
                  </FormField>

                  <div
                    className="md:col-span-2 flex flex-wrap gap-3"
                    aria-label="ช่องทางติดต่อและลิงก์"
                  >
                    {(
                      [
                        ['jobDescriptionUrl', 'เปิด Job Description'],
                        ['companyPageUrl', 'เปิดหน้าเพจ'],
                        ['companyWebsiteUrl', 'เปิดเว็บไซต์'],
                        ['primarySourceUrl', 'เปิดแหล่งอ้างอิงหลัก'],
                        ['secondarySourceUrl', 'เปิดแหล่งอ้างอิงเสริม'],
                      ] as const
                    ).map(([field, label]) => {
                      const value = watch(field);
                      if (
                        typeof value !== 'string' ||
                        !/^https?:\/\//i.test(value)
                      )
                        return null;
                      return (
                        <a
                          key={field}
                          href={value}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-accent underline font-label text-label-sm"
                        >
                          {label}
                        </a>
                      );
                    })}
                    {typeof phone === 'string' &&
                      /^[+\d() .-]+$/.test(phone) && (
                        <a
                          href={`tel:${phone}`}
                          className="text-accent underline font-label text-label-sm"
                        >
                          โทรติดต่อ
                        </a>
                      )}
                    {typeof email === 'string' &&
                      /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && (
                        <a
                          href={`mailto:${email}`}
                          className="text-accent underline font-label text-label-sm"
                        >
                          ส่งอีเมล
                        </a>
                      )}
                  </div>

                  <FormField
                    label="ข้อมูลติดต่อ HR / บริษัท"
                    className="md:col-span-2"
                  >
                    <TextareaInput rows={2} {...register('contact')} />
                  </FormField>

                  <FormField
                    label="คุณสมบัติ / หมายเหตุประกาศ"
                    className="md:col-span-2"
                  >
                    <TextareaInput
                      rows={2}
                      {...register('qualificationsNotes')}
                    />
                  </FormField>

                  <FormField
                    label="แหล่งอ้างอิงหลัก"
                    error={errors.primarySourceUrl?.message}
                    className="md:col-span-2"
                  >
                    <TextInput
                      type="url"
                      {...register('primarySourceUrl')}
                      placeholder="https://..."
                      hasError={Boolean(errors.primarySourceUrl)}
                    />
                  </FormField>

                  <FormField
                    label="แหล่งอ้างอิงเสริม"
                    error={errors.secondarySourceUrl?.message}
                    className="md:col-span-2"
                  >
                    <TextInput
                      type="url"
                      {...register('secondarySourceUrl')}
                      placeholder="https://..."
                      hasError={Boolean(errors.secondarySourceUrl)}
                    />
                  </FormField>

                  <FormField
                    label="ตรวจสอบข้อมูลล่าสุด"
                    className="md:col-span-2"
                  >
                    <TextInput
                      type="date"
                      {...register('verifiedAt')}
                      className="tabular-nums"
                    />
                  </FormField>
                </div>
              </section>

              {/* Inline Delete Confirmation Box (WCAG 3.3.4) */}
              {isEditing && record && showDeleteConfirm && (
                <div className="p-4 rounded-[12px] bg-status-error-bg border border-danger/30 flex flex-col gap-3">
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                    <div className="flex flex-col gap-0.5">
                      <span className="font-label text-label-md text-on-status-error-bg">
                        ต้องการลบ “{record.companyName}”?
                      </span>
                      <span className="font-label text-label-sm text-on-status-error-bg/80">
                        การลบจะนำข้อมูลออกจากแอปและแหล่งข้อมูลที่เชื่อมต่อ
                      </span>
                    </div>
                    <Button
                      variant="danger"
                      size="sm"
                      disabled={
                        busy ||
                        mutationsDisabled ||
                        confirmationName !== record.companyName
                      }
                      onClick={() => void onDelete(confirmationName)}
                      className="shrink-0"
                    >
                      ยืนยันการลบ
                    </Button>
                  </div>
                  <label className="flex flex-col gap-1">
                    <span className="font-label text-label-sm text-on-status-error-bg">
                      พิมพ์ {record.companyName} เพื่อยืนยันการลบ
                    </span>
                    <input
                      type="text"
                      value={confirmationName}
                      onChange={(event) =>
                        setConfirmationName(event.target.value)
                      }
                      autoComplete="off"
                      placeholder={record.companyName}
                      className="w-full min-h-11 px-3 rounded-[10px] border border-danger/40 bg-surface text-body-md text-text-primary focus:outline-none focus:border-danger"
                    />
                  </label>
                </div>
              )}
            </div>

            {onAutoSave && (
              <output className="block bg-surface px-5 md:px-7 pt-3 font-label text-label-sm text-text-secondary">
                {autoSaveStatus}
              </output>
            )}

            {/* Sticky Footer */}
            <footer className="px-5 py-4 md:px-7 md:py-5 border-t border-border bg-surface flex items-center justify-between gap-3 shrink-0">
              <div>
                {isEditing && (
                  <Button
                    variant="danger-icon"
                    size="sm"
                    icon="delete"
                    aria-label="ลบรายการบริษัท"
                    onClick={() => {
                      setShowDeleteConfirm((prev) => !prev);
                      setConfirmationName('');
                    }}
                    className="px-3.5 bg-status-error-bg/60 border-danger/30 text-on-status-error-bg hover:bg-status-error-bg"
                  >
                    ลบ
                  </Button>
                )}
              </div>

              <div className="flex items-center gap-2.5 flex-1 md:flex-none justify-end">
                <Button
                  variant="secondary"
                  size="md"
                  onClick={attemptClose}
                  className="flex-1 md:flex-none"
                >
                  {onAutoSave ? 'ปิด' : 'ยกเลิก'}
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  size="md"
                  disabled={submitDisabled}
                  className="flex-1 md:flex-none"
                >
                  {busy
                    ? 'กำลังบันทึก...'
                    : isEditing
                      ? 'บันทึกการเปลี่ยนแปลง'
                      : 'บันทึกและเพิ่มบริษัท'}
                </Button>
              </div>
            </footer>
          </form>
        </div>
      </div>
    </dialog>
  );
}
