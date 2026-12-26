from mitmproxy import http
from mitmproxy.test import tflow, tutils

from src.games.registry import GAMES_BY_NAME
from src.proxy.hooks import chess, circuits, crosswithfriends, farflung, timeguessr


def test_chess_keeps_api_calls_on_the_page_origin() -> None:
    script = (
        b"function vMe(e){let t=e.split(`.`);if(t.length<2)return e;let[n,...r]=t;"
        b"return n===`api`||n.startsWith(`api-`)?e:Ug()?[`api-${n}`,...r].join(`.`)"
        b":[`api`,...r].join(`.`)}"
        b"let e=new URL(t),n=window.location;if(e.origin!==n.origin)"
        b"if(n.hostname===`localhost`)t=t.replace(e.origin,n.origin);"
        b"x=window.location.hostname===`localhost`;y=a===`api`||b.startsWith(`api-`)?1:2"
    )
    flow = tflow.tflow(
        resp=tutils.tresp(
            content=script, headers=[(b"content-type", b"text/javascript")]
        )
    )
    chess.response(flow)
    assert flow.response is not None
    assert flow.response.content == (
        b"function vMe(e){let t=e.split(`.`);if(t.length<2)return e;let[n,...r]=t;"
        b"return !0?e:Ug()?[`api-${n}`,...r].join(`.`)"
        b":[`api`,...r].join(`.`)}"
        b"let e=new URL(t),n=window.location;if(e.origin!==n.origin)"
        b"if(!0)t=t.replace(e.origin,n.origin);"
        b"x=!0;y=a===`api`||b.startsWith(`api-`)?1:2"
    )


def _script(content: bytes) -> http.HTTPFlow:
    return tflow.tflow(
        resp=tutils.tresp(
            content=content, headers=[(b"content-type", b"text/javascript")]
        )
    )


def _content(flow: http.HTTPFlow) -> bytes | None:
    assert flow.response is not None
    return flow.response.content


def test_circuits_stays_on_the_production_backend() -> None:
    flow = _script(
        b"s=document.location.host.includes(`localhost`)||!!document.location.port;"
        b'a="https://api-staging.puzzmo.com/x";b="http://localhost:8911/y"'
    )
    circuits.response(flow)
    assert _content(flow) == (
        b's=!1;a="https://api.puzzmo.com/x";b="https://api.puzzmo.com/y"'
    )


def test_crosswithfriends_socket_goes_through_the_proxy() -> None:
    flow = _script(b'Qu="downforacross-com.onrender.com",Xu=`https://${Qu}`;')
    crosswithfriends.response(flow)
    assert _content(flow) == (
        b'Qu="downforacross-com.onrender.com",Xu=location.origin;'
    )

    flow.request.path = "/socket.io/?EIO=4"
    crosswithfriends.request(flow)
    assert flow.request.url == "https://downforacross-com.onrender.com/socket.io/?EIO=4"
    assert flow.request.headers["origin"] == GAMES_BY_NAME["crosswithfriends"].origin

    page = tflow.tflow()
    before = page.request.url
    crosswithfriends.request(page)
    assert page.request.url == before


def test_timeguessr_map_bootstraps_through_the_proxy() -> None:
    source = b"fetch(`${C}${o.A.cdnBase}/ma/bootstrap`)"
    flow = _script(source)
    flow.request.path = "/mk/5.x/mapkit.core.js"
    timeguessr.response(flow)
    assert _content(flow) == (
        b'fetch("http://timeguessr.localhost:8080'
        b'/__host/cdn.apple-mapkit.com/ma/bootstrap")'
    )
    other = _script(source)
    timeguessr.response(other)
    assert _content(other) == source


def test_farflung_writes_come_from_its_own_origin() -> None:
    flow = tflow.tflow()
    farflung.request(flow)
    assert "origin" not in flow.request.headers
    flow.request.headers["origin"] = "http://farflung.localhost:8080"
    farflung.request(flow)
    assert flow.request.headers["origin"] == GAMES_BY_NAME["farflung"].origin
