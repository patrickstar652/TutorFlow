import { useState } from "react";
import { message } from "antd";
import AnimatedModal from "./AnimatedModal";

function AddSeat({ seatId, onClose, onSave }) { // 接收 onSave props
  const [name, setName] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  const close = () => {
    onClose(); // 使用 props 傳入的關閉函數
  }

  const handleSubmit = async(e) => {
    e.preventDefault();
    if (!name.trim()) {
      message.warning("請輸入學生姓名");
      return;
    }

    setIsSaving(true);
    try {
      if (onSave) {
        await onSave(name.trim()); // 通知父元件重新載入資料
      }
    } catch(error) {
      console.error("儲存失敗:", error);
      message.error("儲存失敗，請稍後再試");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <AnimatedModal onClose={close} busy={isSaving} labelledBy="add-seat-title" className="max-w-sm p-6">
      <div className="flex justify-between items-center mb-4">
        <h3 id="add-seat-title" className="text-lg font-extrabold text-slate-900">
          編輯座位 {seatId}
        </h3>
        <button
          onClick={close}
          aria-label="關閉座位表單"
          disabled={isSaving}
          className="flex h-9 w-9 items-center justify-center rounded-full text-xl text-slate-400 transition-colors hover:bg-slate-100 hover:text-[#12345c]"
        >
          ×
        </button>
      </div>

      <form onSubmit={handleSubmit}>
        <div className="mb-4">
          <label htmlFor="seat-student-name" className="mb-2 block text-sm font-bold text-slate-700">
            學生姓名
          </label>
          <input
            id="seat-student-name"
            type="text"
            value={name}
            onChange={(e)=>setName(e.target.value)}
            className="tm-input"
            placeholder="請輸入學生姓名"
          />
        </div>

        <div className="flex gap-3 justify-end">
          <button
            type="button"
            onClick={close}
            disabled={isSaving}
            className="tm-secondary-btn px-4 py-2"
          >
            取消
          </button>
          <button
            type="submit"
            className="tm-primary-btn px-4 py-2"
            disabled={isSaving}
          >
            {isSaving ? "儲存中..." : "儲存"}
          </button>
        </div>
      </form>
    </AnimatedModal>
  );
}

export default AddSeat;
