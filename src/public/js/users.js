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
});