def check_box(page, base):
    page.goto(base + "volumetric-weight/")
    page.locator("#slide").press("ArrowRight")
    assert "$3,000 peak" in page.locator("#answer").inner_text()
    page.get_by_role("button", name="Bulky box").click()
    assert "Volume wins at 24" in page.locator("#answer").inner_text()
    page.locator("#height").fill("50")
    assert page.locator("#carry").is_hidden()
    page.locator("#height").fill("12")
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    page.locator("#carry").click()
    page.locator("#example:enabled").wait_for(state="attached")
    assert page.locator("#height").input_value() == "12"
    page.locator("#origin").fill("B3J 1S9")
    with page.expect_popup() as tab:
        page.locator("#box-guide").click()
    box = tab.value
    box.locator("#slide").wait_for()
    assert box.url.endswith("#box=8,100,60,12")
    assert box.locator("#height").input_value() == "12"
    box.close()
