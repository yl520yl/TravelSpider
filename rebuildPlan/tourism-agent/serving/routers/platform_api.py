from datetime import date
from typing import Literal
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field

from core import llm
from data_layer.insights import notes, replay, REGIONS, redact
from workflow.online import online_graph

router = APIRouter(prefix="/api/platform")


@router.get("/data")
def dashboard():
    return {"notes":notes(), "events":replay(), "configured":llm.is_live(), "model":llm.model_name()}


class Turn(BaseModel):
    role: Literal["user", "assistant"]
    text: str = Field(max_length=2400)


class Query(BaseModel):
    question: str = Field(min_length=1,max_length=1200)
    mode: Literal["trip","analysis"]
    city: str = "全省"
    month: str = ""
    topic: str = ""
    event: str = ""
    history: list[Turn] = Field(default_factory=list,max_length=8)


@router.post("/ask")
def ask(q: Query):
    if q.city not in ["全省", *REGIONS] or not q.question.strip():
        raise HTTPException(422,"请检查地区或问题。")
    if q.event:
        if q.mode != "analysis" or q.city != "昆明" or not any(e["id"] == q.event for e in replay()):
            raise HTTPException(422,"请重新选择预警。")
    if q.month and not any(n["date"].startswith(q.month) and q.month == n["date"][:7] for n in notes()):
        raise HTTPException(422,"月份不在样本范围内。")
    if q.topic and not any(n["name"]==q.topic and q.city in ("全省",n["city"]) for n in notes()):
        raise HTTPException(422,"对象与地区不符。")
    if not llm.is_live():
        raise HTTPException(503,"在线模型尚未配置。请在服务端 .env 设置 DASHSCOPE_API_KEY 并重启服务。")
    req = q.model_dump()
    req["question"] = redact(q.question)
    for msg in req["history"]:
        msg["text"] = redact(msg["text"])
    try:
        out = online_graph.invoke({"request":req})
    except Exception as exc:
        msg = str(exc).lower()
        reason = ("请求达到模型限额，请稍后重试。" if "429" in msg else
                  "模型鉴权失败，请核对服务端密钥。" if "401" in msg else
                  "模型请求超时，请稍后重试。" if "timeout" in msg or "timed out" in msg else
                  "回答中的数字或评论编号未通过核验，请重试。" if "unverified" in msg else
                  "模型服务暂不可用或返回格式异常，请稍后重试。")
        raise HTTPException(502,reason) from None
    return {**out["answer"], "sources":out["sources"],"date":date.today().isoformat(),
            "searched":bool(out["plan"].get("kind") not in (None,"无需查询")),
            "region":out["plan"]["region"],"model":llm.model_name()}

