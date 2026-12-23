"""兼容旧版 SSE 客户端，与正式网页共用在线问答。"""
from typing import Literal

from fastapi import APIRouter, HTTPException
from fastapi.responses import StreamingResponse

from core import llm
from serving.routers.platform_api import Query, ask
from serving.sse import sse_stream

router = APIRouter()


class AskRequest(Query):
    mode: Literal["trip", "analysis"] = "trip"


def events(req):
    yield {"type":"start","mode":"live","model":llm.model_name()}
    try:
        result = ask(req)
        lines = [result["summary"]] + [s["title"] + " " + s["body"] for s in result["sections"]]
        yield {"type":"answer","round":1,"content":"\n".join(lines),"structured":result}
    except HTTPException as error:
        yield {"type":"error","message":error.detail}
    yield {"type":"done","stats":{}}


@router.post("/api/chat/stream")
def api_chat_stream(req: AskRequest):
    return StreamingResponse(sse_stream(events(req)), media_type="text/event-stream",
                             headers={"Cache-Control":"no-cache","X-Accel-Buffering":"no"})
