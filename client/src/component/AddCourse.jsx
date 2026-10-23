import { useState } from "react";
import { Select, TimePicker, message } from "antd";
import pickerLocale from "antd/es/date-picker/locale/zh_TW";
import { CalendarDays, Check, ChevronDown, Clock3 } from "lucide-react";
import "antd/dist/reset.css";
import { getApiErrorMessage } from "../api/axiosClient";
import AnimatedModal from "./AnimatedModal";

const courseTimeLocale = {
  ...pickerLocale,
  lang: { ...pickerLocale.lang, now: "現在", ok: "套用時間" },
};

const weekdayOptions = ["星期一", "星期二", "星期三", "星期四", "星期五", "星期六", "星期日"]
  .map((label, index) => ({ label, value: index + 1 }));

const timePickerAppearance = {
  className: "tm-input tm-time-picker",
  classNames: { popup: { root: "tm-time-popup" } },
  locale: courseTimeLocale,
  suffixIcon: <Clock3 size={18} aria-hidden="true" />,
  hideDisabledOptions: true,
};

function renderTimePanel(panel, title) {
  return (
    <div className="tm-time-panel">
      <div className="tm-time-panel-heading">
        <span><Clock3 size={16} aria-hidden="true" />{title}</span>
        <span className="tm-time-panel-format">24 小時制</span>
      </div>
      <div className="tm-time-panel-labels" aria-hidden="true">
        <span>時</span>
        <span>分</span>
      </div>
      {panel}
    </div>
  );
}

function AddCourse({ onClose, onCreate }) {
  // 全底線命名
  const [course_name, set_course_name] = useState("");
  const [weekday, set_weekday] = useState("");       // 使用者未選時是空字串
  const [start_time, set_start_time] = useState(null); // antd v5 dayjs
  const [end_time, set_end_time] = useState(null);
  const [isSaving, setIsSaving] = useState(false);

  const close = () => {
    onClose();
  };

  const handleForm = async (e) => {
    e.preventDefault();

    // 前端基本驗證
    if (!course_name || !weekday || !start_time || !end_time) {
      message.warning("請完整填寫課程資料");
      console.warn("請完整填寫欄位");
      return;
    }
    // 時間檢查：下課必須晚於上課
    if (end_time.isSame(start_time) || end_time.isBefore(start_time)) {
      message.warning("下課時間必須晚於上課時間");
      return;
    }

    setIsSaving(true);
    try {
      await onCreate({
        course_name,
        weekday: Number(weekday),                 // 確保是數字
        start_time: start_time.format("HH:mm"),
        end_time: end_time.format("HH:mm"),
      });
    } catch (error) {
      console.error("❌ 新增課程失敗:", error);
      message.error(getApiErrorMessage(error, "新增課程失敗，請稍後再試"));
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <AnimatedModal onClose={close} busy={isSaving} labelledBy="add-course-title" className="max-w-[30rem] p-6 sm:p-8">
      <form onSubmit={handleForm}>
        <h3 id="add-course-title" className="mb-6 text-center text-2xl font-extrabold text-slate-900">
          加入課表
        </h3>

        <div className="flex flex-col space-y-4">
          {/* 課程名稱 */}
          <div className="flex flex-col space-y-2">
            <label htmlFor="course-name" className="text-sm font-bold text-slate-700">課程名稱</label>
            <input
              id="course-name"
              type="text"
              className="tm-input"
              placeholder="請輸入課程名稱"
              value={course_name}
              onChange={(e) => set_course_name(e.target.value)}
              required
            />
          </div>

          {/* 星期幾 */}
          <div className="flex flex-col space-y-2">
            <label htmlFor="course-weekday" className="text-sm font-bold text-slate-700">上課星期</label>
            <Select
              id="course-weekday"
              aria-required="true"
              className="tm-weekday-select"
              classNames={{ popup: { root: "tm-weekday-popup" } }}
              placeholder="請選擇星期"
              value={weekday || undefined}
              onChange={set_weekday}
              options={weekdayOptions}
              showSearch={false}
              virtual={false}
              listHeight={280}
              suffixIcon={<ChevronDown size={18} aria-hidden="true" />}
              menuItemSelectedIcon={<Check size={16} aria-hidden="true" />}
              popupRender={(menu) => (
                <div>
                  <div className="tm-weekday-popup-heading">
                    <CalendarDays size={16} aria-hidden="true" />選擇上課星期
                  </div>
                  {menu}
                </div>
              )}
            />
          </div>

          {/* 上課時間 */}
          <div className="flex flex-col space-y-2">
            <label htmlFor="course-start" className="text-sm font-bold text-slate-700">上課時間</label>
            <TimePicker
              {...timePickerAppearance}
              id="course-start"
              placeholder="請選擇上課時間"
              panelRender={(panel) => renderTimePanel(panel, "上課時間")}
              required
              format="HH:mm"
              minuteStep={30}
              onChange={(v) => set_start_time(v)}
              value={start_time}
              disabledTime={() => ({
                disabledHours: () =>
                  Array.from({ length: 9 }, (_, i) => i).concat(
                    Array.from({ length: 2 }, (_, i) => 22 + i)
                  ),
                disabledMinutes: () => [],
                disabledSeconds: () => [],
              })}
            />
          </div>

          {/* 下課時間 */}
          <div className="flex flex-col space-y-2">
            <label htmlFor="course-end" className="text-sm font-bold text-slate-700">下課時間</label>
            <TimePicker
              {...timePickerAppearance}
              id="course-end"
              placeholder="請選擇下課時間"
              panelRender={(panel) => renderTimePanel(panel, "下課時間")}
              required
              format="HH:mm"
              minuteStep={30}
              onChange={(v) => set_end_time(v)}
              value={end_time}
              disabledTime={() => ({
                disabledHours: () =>
                  Array.from({ length: 9 }, (_, i) => i).concat(
                    Array.from({ length: 2 }, (_, i) => 22 + i)
                  ),
                disabledMinutes: () => [],
                disabledSeconds: () => [],
              })}
            />
          </div>
        </div>

        <div className="flex gap-3 mt-6">
          <button
            type="submit"
            className="tm-primary-btn flex-1 py-2.5"
            disabled={isSaving}
          >
            {isSaving ? "儲存中..." : "確認"}
          </button>
          <button
            type="button"
            onClick={close}
            disabled={isSaving}
            className="tm-secondary-btn flex-1 py-2.5"
          >
            關閉
          </button>
        </div>
      </form>
    </AnimatedModal>
  );
}

export default AddCourse;
