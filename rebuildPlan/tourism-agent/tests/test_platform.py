from unittest.mock import patch
import pytest
from fastapi import HTTPException
from data_layer.insights import regional, replay, window
from serving.routers.platform_api import ask, Query
from workflow import online


def test_regional():
    assert [regional(k)["total"] for k in ("全省","大理","丽江","怒江")] == [112,23,17,0]
    assert regional("大理",topic="翠湖")["total"]==0
    assert all(row["city"]=="大理" for row in regional("大理")["samples"])


def test_replay():
    e=next(e for e in replay() if e["id"]=="长水机场片区酒店@2025-06")
    assert (e["base_k"],e["base_n"],e["delta"],len(e["evidence"]))==(40,115,12.7,19)
    assert len(set(r["id"] for r in e["evidence"]))==19
    assert window([{"n":100,"k":10}]*3+[{"n":200,"k":20}]) is None
    assert window([{"n":100,"k":10}]*3+[{"n":29,"k":20}]) is None


def test_model_required():
    with patch.object(online.llm,"is_live",return_value=False),pytest.raises(HTTPException) as err:
        ask(Query(question="景点",mode="trip"))
    assert err.value.status_code==503


def test_alert_no_search():
    with patch.object(online.llm,"is_live",return_value=True),patch.object(online.llm,"chat_json",return_value={"summary":"模拟"}) as model,patch.object(online,"bing_search") as search:
        ans=ask(Query(question="为什么",mode="analysis",city="昆明",event="长水机场片区酒店@2025-06"))
        assert not ans["searched"] and not search.called
        assert "12.7" in model.call_args.args[1]


def test_travel_followup(monkeypatch):
    monkeypatch.setenv("KIMI_SEARCH","0")
    mock=[{"region":"大理","place":"洱海","kind":"路线","preferences":["安静","便宜"]},{"summary":"安排 [1] [2]"}]
    with patch.object(online.llm,"is_live",return_value=True),patch.object(online.llm,"chat_json",side_effect=mock) as model,patch.object(online,"bing_search",return_value={"items":[{"title":"洱海","snippet":"大理","url":"https://example.org/"}]}) as search,patch.object(online.kimi_search,"search_pro",return_value={}):
        ans=ask(Query(question="那交通呢",mode="trip",history=[{"role":"user","text":"洱海安静便宜的地方"}]))
        assert ans["summary"]=="安排 [1] （引用未核实）"
        assert search.called and "安静" in model.call_args.args[1]
        assert len(ans["sources"])==1


def test_unavailable():
    with patch.object(online.llm,"is_live",return_value=True),patch.object(online.llm,"chat_json",side_effect=RuntimeError("429")),pytest.raises(HTTPException) as err:
        ask(Query(question="推荐",mode="trip"))
    assert err.value.status_code==502 and "限额" in err.value.detail


@pytest.mark.parametrize("text",["负面率99%","参见 C99999","上升12.7%"])
def test_block_wrong_claim(text):
    with patch.object(online.llm,"is_live",return_value=True),patch.object(online.llm,"chat_json",return_value={"summary":text}),pytest.raises(HTTPException) as err:
        ask(Query(question="预警依据",mode="analysis",city="昆明",event="长水机场片区酒店@2025-06"))
    assert "核验" in err.value.detail

