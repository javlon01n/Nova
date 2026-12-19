console.log("Users frontend javascript file");

$(function () {
    $(".member-status").on("change", function (e) {
    const id = e.target.id,
     select = $(`#${id}.member-status`),
     memberStatus = select.val();
    console.log("memberStatus", memberStatus);

    select.removeClass("status-active status-block status-delete")
     .addClass("status-" + memberStatus.toLowerCase());

        axios
        .post("/admin/user/edit", {
            _id: id,
            memberStatus: memberStatus,
        })
        .then((response) => {
            console.log("response:", response);
            const result = response.data;
            console.log("result:", result);

            if (result.data) {
                $(".member-status").blur();
            } else alert("User update failed!");
        })
        .catch((err)=> {
            console.log(err);
            alert("User update failed");

        });
    });

    $(".mark-read-btn").on("click", function () {
        const btn = $(this),
         id = btn.data("id");

        axios
        .post(`/admin/message/${id}/read`)
        .then((response) => {
            const result = response.data;
            if (result.data) {
                const row = btn.closest("tr");
                row.removeClass("row-unread");
                row.find(".unread-dot").remove();
                row.find(".status-pill").removeClass("warn").addClass("ok").text("Read");
                btn.remove();
            } else alert("Message update failed!");
        })
        .catch((err) => {
            console.log(err);
            alert("Message update failed!");
        });
    });
});