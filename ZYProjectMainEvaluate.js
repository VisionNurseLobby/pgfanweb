var g_djlsh = ''; //登记流水号
var g_tjbh = ''; //体检编号
var g_tjcs = ''; //体检次数
var g_xm = ''; //姓名
var g_xb = ''; //性别 （0女 1男 %不详）全局变量存 0 1 %
var g_currentIndex = -1; //当前索引，用于上一个下一个
var g_personNum = 0; //人员数量
var g_currUserID = ""; //当前登录用户的ID
var g_currUserName = ""; //当前用户姓名
var g_currUserType = ""; //当前用户类型 1=医生，2=操作员
var g_czyNo = "";  //操作员编号
var g_czyName = ""; //操作员姓名 

var g_diagDepartNo = ""; //添加诊断里选择的科室ID
var g_diagDepartName = ""; //添加诊断里选择的科室名称
var g_pageType = "0";  //总检页面标志
var g_zsFlag = false; //是否有综述标志
var detailResultData = null; //明细结果数据
var ReportTempletName = ""; //体检报告默认模板
var g_PrimaryReview = "Y"; //初审医生诊台开启状态 Y=开启，N=关闭
var g_HaveEdit = 0; //当前人员信息是否被修改 0=未修改，1=已修改
var g_sugArr = [];  //已经添加的诊断建议，用于过滤
var g_sugDbArr = []; //双击添加时的诊断建议
var g_sugNum = 0; //诊断建议的数量，用于移动到指定位置时判断输入是否合格
var g_PosiMaxIndex = 0; //阳性结果的最大索引
var g_filename = "";
var g_sex = "%";//性别 0女 1男 %不详
var g_sumover = "0";  //状态（0未检 1已总检 2在检 3待总检 4已初审 5已终审） 1表示已评价
var g_auditStatus = "0";//审核状态（0未审核 1已审核）
var g_IsTJ = "0";//是否是团检（0不是 1是 DWBH为0000是个检 否则是团检）
var g_zzUpateFlag = "0";//症状数据是否有修改（0没有 1有）
var g_fcUpdateFlag = "0";//复查项目用户是否修改
var checkResult_falg = true;


var pageIndex = 1;//默认起始页

/**默认分页大小 50 */
var g_pageSize = 50;//分页大小

var g_sumPage = 0;//总页数


/** 所有已选的有害要素（用户选择的、之前读取的不可以修改的 BH:BH Name:Name UpdateFlag:UpdateFlag  UpdateFlag 0不可以删除 1可以删除）*/
var AllSelectedYHYSArry = [];
var AllSelectedTJJYArry = [];
/**职业史有害因素{Index:Index,YHYSBH:YHYSBH,YHYSName:YHYSName} 序号 有害因素编号 有害因素名称 */
var ZYSYHYSArry = [];


var RemoveTypeName = ""      //公共删除类型
//初始化高度
var bodyH = $("body").height();
var zuheAbsBosWidth = $(".allColBox").width() - 142;
var zuheMoveNum = 0;

if ((navigator.userAgent.indexOf('MSIE') >= 0)
    && (navigator.userAgent.indexOf('Opera') < 0)) {
    $("input[disabled='disabled']").each(function () {
    });
}
$("#PeopleTableList").css("height", "430px !important")

//【1891】202303 CJS 获取当前日期往前N天的日期
var timeController = {
    getDay: function (day) {
        var today = new Date();
        var targetday_milliseconds = today.getTime() + 1000 * 60 * 60 * 24 * day;
        today.setTime(targetday_milliseconds);

        var tYear = today.getFullYear();
        var tMonth = today.getMonth();
        var tDate = today.getDate();
        tMonth = this.doHandleMonth(tMonth + 1);
        tDate = this.doHandleMonth(tDate);
        return tYear + "-" + tMonth + "-" + tDate;
    },
    doHandleMonth: function (month) {
        var m = month;
        if (month.toString().length == 1) {
            m = "0" + month;
        }
        return m;
    }
}

//消息弹窗
function showMsgModal(msg, title) {
    if (!title) {
        title = "提示";
    }
    lc.askPop({
        title: title,
        content: msg
    });
}

//获取get参数值
function getQueryString(name) {
    var reg = new RegExp("(^|&)" + name + "=([^&]*)(&|$)", "i");
    var reg_rewrite = new RegExp("(^|/)" + name + "/([^/]*)(/|$)", "i");
    var r = window.location.search.substr(1).match(reg);
    var q = window.location.pathname.substr(1).match(reg_rewrite);
    if (r != null) {
        return decodeURI(r[2]);
    } else if (q != null) {
        return decodeURI(q[2]);
    } else {
        return null;
    }
}


$(function () {
    var currUrl = document.location.toString();

    //初始化状态
    g_auditStatus = "0";
    g_sumover = "0";
    g_tjbh = "";
    g_tjcs = "";

    // 页面加载完成后绑定事件 liteng 20250213
    addEvent(window, "load", function () {
        var jhglN = document.getElementById("JHGL_N");
        var jhglY = document.getElementById("JHGL_Y");

        // 监听接害工龄的年和月输入框的变化
        addEvent(jhglN, "change", calculateJHRQ);
        addEvent(jhglY, "change", calculateJHRQ);
    });
    ResetBasePage();
    ResetZZPage();
    ResetPJPage();
    ResetFCPage();
    ResetZDZMSPage();

    ResetButtonStatus();

    $("#SFXY_check").val("");
    $("#SFYJ_check").val("");

    var checkUrlFlag = true;//检查路由参数（false 检查不通过,true 通过）路由必须有UserID 并且GZRY表有数据

    $.ajax({
        type: "post",
        url: "InformationAudit.ashx",
        data: {
            "dataType": "LoadParameter",
            "strUrl": currUrl
        },
        dataType: "json",
        async: false,
        success: function (data) {
            if (data.RetCode == "0") {
                showMsgModal("页面路由参数错误", "异常提示");
                checkUrlFlag = false;
            } else if (data.RetCode == "1") {
                //获取路由上当前登录的用户Id
                var UserID = data.UserID;
                if (UserID != null && UserID != "" && UserID != undefined) {
                    g_currUserID = UserID;
                    g_currUserType = data.LX;//用于审核时判断当前登录的账号是医生还是操作员 pgr 2022-09-27
                }
                var UserName = data.UserName;
                if (UserName != null && UserName != "" && UserName != undefined) {
                    g_currUserName = UserName;
                }
            }
        },
        error: function (XMLHttpRequest, textStatus, errorThrown) {
            showMsgModal("状态：" + textStatus + "<br/>出错提示：" + errorThrown, "页面路由参数错误");
            checkUrlFlag = false;
        }
    });
    if (!checkUrlFlag) {
        return false;
    }

    var conScrollH = bodyH - 430;
    $(".conScrollBox").css("height", conScrollH + "px");

    //初始化基本信息头部按钮置灰父级div添加class f0f0置灰
    ZHJBXX_top("#XM");
    ZHJBXX_top("#Age");
    ZHJBXX_top("#CSNYR");
    ZHJBXX_top("#XB");
    ZHJBXX_top("#DWMC");

    //头部选项夹切换
    OptionsFolderClick();

    //人员列表点击空白出隐藏Modal
    $(document).on("click", ".indexModalBox .modal", function () {
        $(".indexModalBox").addClass("hide");
    })

    //显示人员列表
    $(".leftPeoBtn").click(function () {
        $("#peopleList .tableContent").css("height", ($("body").height() - 260) + "px");
        if ($("#peopleList").hasClass("hide")) {
            $("#peopleList").removeClass("hide");
        }
    });

    //默认体检时间
    //加载默认时间(近一个月)
    var myDate = new Date();
    var year = myDate.getFullYear();   //获取完整的年份(4位,1970-????)
    var month = myDate.getMonth();      //获取当前月份(0-11,0代表1月)
    var day = myDate.getDate();       //获取当前日(1-31) 
    var startTime = "";
    if (month == 0) {
        startTime = (year - 1) + "-" + 12 + "-" + day;
    } else {
        startTime = year + "-" + (month) + "-" + day;
    }
    var endTime = year + "-" + (month + 1) + "-" + day;

    //【1891】202303 CJS 日期往前推一个月的逻辑调整，改为往前30天（原代码可能整出不存在的日期）
    startTime = timeController.getDay(-30);

    $("#TJRQBegin").val(startTime);
    $("#TJRQEnd").val(endTime);

    //默认加载列表 
    LoadDataByPage(1);

    //下拉框点击弹窗 响应事件
    commenTitleSelect();


    //判断诊断证明书是否显示
    IsShowZDZMS();

    //默认加载全部的单位
    GetDWList('');

    //头部检索 右侧点击查询事件
    $(".searchInput .hover").click(function () {
        var inputValue = $("#inputValue").val();
        CheckIsNeedUpdate_ZDJY_ZS(inputValue);
    });

    //人员列表行点击事件
    $(document).on("click", "#personListTable tr", function () {
        $("#personListTable tr").removeClass("active");
        $(this).addClass("active");
    });


    //诊断建议列表 全选 取消全选
    $(".zdjyResult .selfChecbtnAll").click(function () {
        var obj = $(this);
        if (g_auditStatus == "0") {
            return false;
        }
        //已评价不能操作 
        if (g_sumover == "1") {
            return false;
        }
        if (obj.hasClass('lcCheckBoxFalse')) {
            obj.removeClass('lcCheckBoxFalse').addClass("lcCheckBoxTrue");
            $(".lisCheckBox").find("tr").find("span").each(function (i, v) {
                $(this).removeClass('lcCheckBoxFalse').addClass("lcCheckBoxTrue");
            })
        }
        else {
            obj.removeClass('lcCheckBoxTrue').addClass("lcCheckBoxFalse");
            $(".lisCheckBox").find("tr").find("span").each(function (i, v) {
                $(this).removeClass('lcCheckBoxTrue').addClass("lcCheckBoxFalse");
            })
        }
    });

    //诊断建议列表 复选框勾选事件
    $(document).on("click", "#ZDJYTableContent span.allCh", function () {
        if (g_auditStatus == "0") {
            return false;
        }
        //已评价不能操作 
        if (g_sumover == "1") {
            return false;
        }
        if ($(this).hasClass("lcCheckBoxTrue")) {
            $(this).removeClass("lcCheckBoxTrue").addClass("lcCheckBoxFalse");
            $(".zdjyResult .selfChecbtnAll").removeClass("lcCheckBoxTrue").addClass("lcCheckBoxFalse");
        } else {
            $(this).removeClass("lcCheckBoxFalse").addClass("lcCheckBoxTrue");
            var checkTrueCount = $("#ZDJYTableContent tr span.lcCheckBoxTrue").length;
            var allCount = $("#ZDJYTableContent tr").length;
            $(".zdjyResult .selfChecbtnAll").removeClass("lcCheckBoxTrue").addClass("lcCheckBoxFalse");
            if (checkTrueCount == allCount) {
                $(".zdjyResult .selfChecbtnAll").removeClass("lcCheckBoxFalse").addClass("lcCheckBoxTrue");
            }
        }
    });

    //有害因素删除
    $(document).on("click", "#YHYSBox .cleacX", function () {
        var obj = $(this);
        if (g_auditStatus == "1") {
            //已审核
            return false;
        }
        if (g_sumover == "1") {
            //已评价
            return false;
        }
        lc.askPop({
            title: "删除提醒",//标题
            content: "确定删除当前有害因素吗？", //弹窗内容
            btn: ['是', '否'], //默认值单个按钮确认
            success: function () {
                lc.closeAskPop();
                obj.parent().remove();

                var topYHYS = "";//头像旁边的有害因素
                $("#YHYSBox .border1").each(function () {
                    var YHYSName = $(this).attr("YHYSName");
                    topYHYS += YHYSName + "、";
                });
                $("#yhys").attr("title", "");
                $("#yhys").text("有害因素：", "");
                if (topYHYS != "") {
                    topYHYS = topYHYS.substring(0, topYHYS.length - 1);
                    $("#yhys").attr("title", topYHYS);
                    $("#yhys").text("有害因素：" + topYHYS);
                }




                //hurm 20250623
                var YHYSBHStr = "";//有害因素编号 多个#分隔
                var YHYSNameStr = "";//有害因素名称 多个#分隔
                var YHYSUpdateFlagStr = "";//有害因素能否删除标识（0不能删除 1可以删除） 多个#分隔
                $("#YHYSBox .border1").each(function () {
                    YHYSBHStr += $(this).attr("YHYSBH") + "#";
                    YHYSNameStr += $(this).attr("YHYSName") + "#";
                    YHYSUpdateFlagStr += $(this).attr("UpdateFlag") + "#";
                });
                $("#AddYHYS").attr("yhysbh", YHYSBHStr);
                $("#AddYHYS").attr("yhysname", YHYSNameStr);
                $("#AddYHYS").attr("yhysupdateflag", YHYSUpdateFlagStr);




            }, //第一个按钮回调函数 默认关闭询问框
            fail: function () {
                lc.closeAskPop();
            } //第二个按钮回调函数 默认关闭询问框
        })
    });

    //建议内容删除  2024年7月3日  dengsp
    //$(document).on("click", "#addjybtn", function () {
    //    var obj = $(this);
    //    lc.askPop({
    //        title: "删除提醒",//标题
    //        content: "确定删除当前建议吗？", //弹窗内容
    //        btn: ['是', '否'], //默认值单个按钮确认
    //        success: function () {
    //            lc.closeAskPop();
    //            obj.parent().remove();

    //            var topYHYS = "";//头像旁边的有害因素
    //            $("#JYBox .border1").each(function () {
    //                var YHYSName = $(this).attr("YHYSName");
    //                topYHYS += YHYSName + "、";
    //            });
    //            $("#yhys").attr("title", "");
    //            $("#yhys").text("建议：", "");
    //            if (topYHYS != "") {
    //                topYHYS = topYHYS.substring(0, topYHYS.length - 1);
    //                $("#yhys").attr("title", topYHYS);
    //                $("#yhys").text("建议：" + topYHYS);
    //            }
    //            //UpdateFlag: FlagArry[i]
    //        }, //第一个按钮回调函数 默认关闭询问框
    //        fail: function () {
    //            lc.closeAskPop();
    //        } //第二个按钮回调函数 默认关闭询问框
    //    })
    //});

    //点击“添加有害因素”
    $("#AddYHYS").click(function () {
        $(".YHYSSearchStr").val("");
        if (g_auditStatus == "1") {
            return false;
        }
        //已评价不能操作 
        if (g_sumover == "1") {
            return false;
        }
        //guojunjie at 20240604
        //if (g_IsTJ == "1") {
        //    //团检不能操作添加
        //    return false;
        //}
        $("#YHModal .ZYYHYS").text("添加有害因素");
        if (g_tjbh == "" | g_tjcs == "") {
            lc.layMsg("请先选择人员");
            return false;
        }

        //获取到已选的有害因素（所有的 可以编辑和不可以编辑的）
        var YHYSBHStr = "";//有害因素编号 多个#分隔
        var YHYSNameStr = "";//有害因素名称 多个#分隔
        var YHYSUpdateFlagStr = "";//有害因素能否删除标识（0不能删除 1可以删除） 多个#分隔

        YHYSBHStr = $("#AddYHYS").attr("yhysbh");
        YHYSNameStr = $("#AddYHYS").attr("yhysname");
        YHYSUpdateFlagStr = $("#AddYHYS").attr("yhysupdateflag");

        var YHYSArry = [];
        if (YHYSBHStr != "" && YHYSNameStr != "" && YHYSUpdateFlagStr != "") {
            var BHArry = YHYSBHStr.split('#');
            var NameArry = YHYSNameStr.split('#');
            var FlagArry = YHYSUpdateFlagStr.split('#');
            for (var i = 0; i < BHArry.length; i++) {
                if (BHArry[i] != "" && NameArry[i] != "" && FlagArry[i] != "") {
                    YHYSArry.push({ BH: BHArry[i], Name: NameArry[i], UpdateFlag: FlagArry[i] });
                }
            }
        }

        //获取已选的编号
        var YHYSBHArry = YHYSArry;
        GetYHYSList("", YHYSBHArry);//加载有害要素列表数据

        setTableBg();
        lc.openModal('#YHModal');

    });

    ///添加建议 2024年6月28日  dengsp
    $("#AddTJJY").click(function () {
        $(".YHYSSearchStr").val("");
        //if (g_auditStatus == "1") {
        //    return false;
        //}
        //已评价不能操作 
        if (g_sumover == "1") {
            return false;
        }
        //guojunjie at 20240604
        //if (g_IsTJ == "1") {
        //    //团检不能操作添加
        //    return false;
        //}
        $("#JYModal .ZYYHYS").text("添加建议");
        if (g_tjbh == "" | g_tjcs == "") {
            lc.layMsg("请先选择人员");
            return false;
        }

        //获取到已选的建议（所有的 可以编辑和不可以编辑的）
        var YHYSBHStr = "";//建议编号 多个#分隔
        var YHYSNameStr = "";//建议名称 多个#分隔
        var YHYSUpdateFlagStr = "";//建议能否删除标识（0不能删除 1可以删除） 多个#分隔

        YHYSBHStr = $("#AddTJJY").attr("yhysbh");
        YHYSNameStr = $("#AddTJJY").attr("yhysname");
        YHYSUpdateFlagStr = $("#AddTJJY").attr("yhysupdateflag");

        var YHYSArry = [];
        if (YHYSBHStr != "" && YHYSNameStr != "" && YHYSUpdateFlagStr != "" && YHYSBHStr != undefined && YHYSNameStr != undefined && YHYSUpdateFlagStr != undefined) {
            var BHArry = YHYSBHStr.split('#');
            var NameArry = YHYSNameStr.split('#');
            var FlagArry = YHYSUpdateFlagStr.split('#');
            for (var i = 0; i < BHArry.length; i++) {
                if (BHArry[i] != "" && NameArry[i] != "" && FlagArry[i] != "") {
                    YHYSArry.push({ BH: BHArry[i], Name: NameArry[i], UpdateFlag: FlagArry[i] });
                }
            }
        }

        //获取已选的编号
        var YHYSBHArry = YHYSArry;
        GetJYList("", YHYSBHArry);//加载建议列表数据

        setTableBg();

        //lc.openModal('#YHModal');

        lc.openModal('#JYModal');

    });



    //有害因素弹窗中的查询
    $(".YHYSSearch").click(function () {
        var YHYSSearchStr = $(".YHYSSearchStr").val();//检索输入框的值  
        var YHYSBHArry = AllSelectedYHYSArry;
        GetYHYSList(YHYSSearchStr, YHYSBHArry);//加载有害要素列表数据 
    });

    //有害因素 表格全选/取消全选 事件 
    var checkFlag = false;//“全选”勾选状态 默认是不勾选的
    $("#selectAll").click(function (e) {
        var evt = e || window.event;
        evt.stopPropagation ? evt.stopPropagation() : (evt.cancelBubble = true);
        var objSelectAll = $(this);
        //获取到已选的有害因素（所有的 可以编辑和不可以编辑的）
        var YHYSBHStr = "";//有害因素编号 多个#分隔
        var YHYSNameStr = "";//有害因素名称 多个#分隔
        var YHYSUpdateFlagStr = "";//有害因素能否删除标识（0不能删除 1可以删除） 多个#分隔

        YHYSBHStr = $("#AddYHYS").attr("yhysbh");
        YHYSNameStr = $("#AddYHYS").attr("yhysname");
        YHYSUpdateFlagStr = $("#AddYHYS").attr("yhysupdateflag");

        var YHYSArry = [];
        if (YHYSBHStr != "" && YHYSNameStr != "" && YHYSUpdateFlagStr != "") {
            var BHArry = YHYSBHStr.split('#');
            var NameArry = YHYSNameStr.split('#');
            var FlagArry = YHYSUpdateFlagStr.split('#');
            for (var i = 0; i < BHArry.length; i++) {
                if (BHArry[i] != "" && NameArry[i] != "" && FlagArry[i] != "") {
                    YHYSArry.push({ BH: BHArry[i], Name: NameArry[i], UpdateFlag: FlagArry[i] });
                }
            }
        }

        //当前的状态
        var checkFlagClass = objSelectAll.attr("class");
        checkFlag = checkFlagClass == "lcCheckBoxFalse" ? true : false;

        if (checkFlag) {
            //全选     
            $("#YHYSModalTable table tr").each(function (i, v) {
                var obj = $(this);
                var spanObj = obj.find("span");
                var BH = spanObj.attr("data-id");
                var YHYSName = spanObj.attr("data-text");
                var UpdateFlag = spanObj.attr("UpdateFlag");//0不可以选择 1可以选择  
                if (UpdateFlag == "1") {
                    if (BH != undefined && BH != null && BH != "" && YHYSName != undefined && YHYSName != null && YHYSName != "") {
                        var IsHave = 0;
                        if (YHYSArry != null && YHYSArry.length > 0) {
                            for (var i = 0; i < YHYSArry.length; i++) {
                                if (BH == YHYSArry[i].BH && YHYSName == YHYSArry[i].Name) {
                                    IsHave = 1;
                                }
                            }
                        }
                        if (IsHave == 0) {
                            YHYSArry.push({ BH: BH, Name: YHYSName, UpdateFlag: "1" });
                            spanObj.removeClass("lcCheckBoxFalse").addClass("lcCheckBoxTrue");
                            obj.removeClass("trActive").addClass("trActive");
                        }
                    }
                }
            });
            $("#selectAll").removeClass("lcCheckBoxFalse").addClass("lcCheckBoxTrue");
        }
        else {
            //取消全选    
            $("#YHYSModalTable table tr").each(function (i, v) {
                var obj = $(this);
                var spanObj = obj.find("span");
                var BH = spanObj.attr("data-id");
                var YHYSName = spanObj.attr("data-text");
                var UpdateFlag = spanObj.attr("UpdateFlag");//0不可以选择 1可以选择  
                if (UpdateFlag == "1") {
                    if (BH != undefined && BH != null && BH != "" && YHYSName != undefined && YHYSName != null && YHYSName != "") {
                        var IsHave = 0;
                        if (YHYSArry != null && YHYSArry.length > 0) {
                            for (var j = 0; j < YHYSArry.length; j++) {
                                if (BH == YHYSArry[j].BH && YHYSName == YHYSArry[j].Name) {
                                    IsHave = 1;
                                    YHYSArry.splice(j, 1);
                                }
                            }
                        }
                        if (IsHave == 1) {
                            spanObj.removeClass("lcCheckBoxTrue").addClass("lcCheckBoxFalse");
                            obj.removeClass("trActive");
                        }
                    }
                }
            });
            $("#selectAll").removeClass("lcCheckBoxTrue").addClass("lcCheckBoxFalse");
        }

        YHYSBHStr = "";
        YHYSNameStr = "";
        YHYSUpdateFlagStr = "";

        if (YHYSArry != null && YHYSArry.length > 0) {
            for (var i = 0; i < YHYSArry.length; i++) {
                if (YHYSArry[i].BH != "" && YHYSArry[i].Name != "" && YHYSArry[i].UpdateFlag != "") {
                    YHYSBHStr += YHYSArry[i].BH + "#";
                    YHYSNameStr += YHYSArry[i].Name + "#";
                    YHYSUpdateFlagStr += YHYSArry[i].UpdateFlag + "#";
                }
            }
            $("#AddYHYS").attr("yhysbh", YHYSBHStr);
            $("#AddYHYS").attr("yhysname", YHYSNameStr);
            $("#AddYHYS").attr("yhysupdateflag", YHYSUpdateFlagStr);
            $(".YHYSSearchStr").attr("data-id", YHYSBHStr);
        }
        else {
            $("#AddYHYS").attr("yhysbh", "");
            $("#AddYHYS").attr("yhysname", "");
            $("#AddYHYS").attr("yhysupdateflag", "");
            $(".YHYSSearchStr").attr("data-id", "");
        }
    })

    //有害因素弹窗 列表行点击事件 有害要素可以多选
    $(document).on("click", "#YHModal table tbody tr", function () {
        var UpdateFlag = $(this).attr("UpdateFlag");//如果是不可选择的行，事件阻止
        if (UpdateFlag == "0") {
            return false;
        }
        var obj = $(this);
        var that = $(this).find("span");
        var BH = that.attr("data-id");
        var YHYSName = that.attr("data-text");


        //获取到已选的有害因素（所有的 可以编辑和不可以编辑的）
        var YHYSBHStr = "";//有害因素编号 多个#分隔
        var YHYSNameStr = "";//有害因素名称 多个#分隔
        var YHYSUpdateFlagStr = "";//有害因素能否删除标识（0不能删除 1可以删除） 多个#分隔

        YHYSBHStr = $("#AddYHYS").attr("yhysbh");
        YHYSNameStr = $("#AddYHYS").attr("yhysname");
        YHYSUpdateFlagStr = $("#AddYHYS").attr("yhysupdateflag");

        var YHYSArry = [];
        if (YHYSBHStr != "" && YHYSNameStr != "" && YHYSUpdateFlagStr != "") {
            var BHArry = YHYSBHStr.split('#');
            var NameArry = YHYSNameStr.split('#');
            var FlagArry = YHYSUpdateFlagStr.split('#');
            for (var i = 0; i < BHArry.length; i++) {
                if (BHArry[i] != "" && NameArry[i] != "" && FlagArry[i] != "") {
                    YHYSArry.push({ BH: BHArry[i], Name: NameArry[i], UpdateFlag: FlagArry[i] });
                }
            }
        }


        var removeOrAddFlag = 0;//添加或移除（0移除 1添加）
        //判断选中状态
        if (that.hasClass("lcCheckBoxTrue")) {
            //当前是选中状态 (执行取消选中)
            that.removeClass('lcCheckBoxTrue').addClass("lcCheckBoxFalse");
            obj.removeClass("trActive")
            removeOrAddFlag = 0;
        } else {
            //当前是未选中状态 （执行选中）
            that.removeClass('lcCheckBoxFalse').addClass("lcCheckBoxTrue");
            obj.addClass("trActive")
            removeOrAddFlag = 1;
        }

        var IsExsit = 0;//是否存在 1存在 0不存在
        for (var i = 0; i < YHYSArry.length; i++) {
            if (BH == YHYSArry[i].BH && YHYSName == YHYSArry[i].Name) {
                IsExsit = 1;
            }
        }
        if (IsExsit == 1) {
            if (removeOrAddFlag == 0) {
                for (var i = 0; i < YHYSArry.length; i++) {
                    if (BH == YHYSArry[i].BH && YHYSName == YHYSArry[i].Name) {
                        YHYSArry.splice(i, 1);
                    }
                }
            }
        } else {
            if (removeOrAddFlag == 1) {
                //添加
                YHYSArry.push({ BH: BH, Name: YHYSName, UpdateFlag: "1" });
            }
        }
        YHYSBHStr = "";
        YHYSNameStr = "";
        YHYSUpdateFlagStr = "";

        if (YHYSArry != null && YHYSArry.length > 0) {
            for (var i = 0; i < YHYSArry.length; i++) {
                if (YHYSArry[i].BH != "" && YHYSArry[i].Name != "" && YHYSArry[i].UpdateFlag != "") {
                    YHYSBHStr += YHYSArry[i].BH + "#";
                    YHYSNameStr += YHYSArry[i].Name + "#";
                    YHYSUpdateFlagStr += YHYSArry[i].UpdateFlag + "#";
                }
            }
            $("#AddYHYS").attr("yhysbh", YHYSBHStr);
            $("#AddYHYS").attr("yhysname", YHYSNameStr);
            $("#AddYHYS").attr("yhysupdateflag", YHYSUpdateFlagStr);
            $(".YHYSSearchStr").attr("data-id", YHYSBHStr);
        }
        else {
            $("#AddYHYS").attr("yhysbh", "");
            $("#AddYHYS").attr("yhysname", "");
            $("#AddYHYS").attr("yhysupdateflag", "");
            $(".YHYSSearchStr").attr("data-id", "");
        }
        //allYHBtn();
    });

    //有害因素弹窗 确定按钮事件 
    $(document).on("click", "#SaveYHYSBtn", function () {
        //清空检索输入框
        $(".YHYSSearchStr").val("");
        $("#YHYSBox").html(""); //清空页面有害因素数据

        //获取到已选的有害因素（所有的 可以编辑和不可以编辑的）
        var YHYSBHStr = "";//有害因素编号 多个#分隔
        var YHYSNameStr = "";//有害因素名称 多个#分隔
        var YHYSUpdateFlagStr = "";//有害因素能否删除标识（0不能删除 1可以删除） 多个#分隔

        YHYSBHStr = $("#AddYHYS").attr("yhysbh");
        YHYSNameStr = $("#AddYHYS").attr("yhysname");
        YHYSUpdateFlagStr = $("#AddYHYS").attr("yhysupdateflag");

        var YHYSArry = [];
        if (YHYSBHStr != "" && YHYSNameStr != "" && YHYSUpdateFlagStr != "") {
            var BHArry = YHYSBHStr.split('#');
            var NameArry = YHYSNameStr.split('#');
            var FlagArry = YHYSUpdateFlagStr.split('#');
            for (var i = 0; i < BHArry.length; i++) {
                if (BHArry[i] != "" && NameArry[i] != "" && FlagArry[i] != "") {
                    YHYSArry.push({ BH: BHArry[i], Name: NameArry[i], UpdateFlag: FlagArry[i] });
                }
            }
        }
        AllSelectedYHYSArry = [];
        AllSelectedYHYSArry = YHYSArry;

        //获取已选的有害因素 
        var CanDeleteHtml = '';//能删除的（看具体需要，解决排序问题 先排能删除的，后排不能删除的，或其它）
        var OtherHtml = '';//不能删除的
        var topYHYS = "";//头像旁边的有害因素
        if (AllSelectedYHYSArry != null && AllSelectedYHYSArry.length > 0) {
            for (var i = 0; i < AllSelectedYHYSArry.length; i++) {
                if (AllSelectedYHYSArry[i].UpdateFlag == "0") {
                    //不可删除的
                    var _html = '<div class="border1" yhysBH="' + AllSelectedYHYSArry[i].BH + '" title="' + AllSelectedYHYSArry[i].Name + '"  UpdateFlag="0"  YHYSName="' + AllSelectedYHYSArry[i].Name + '" >' + AllSelectedYHYSArry[i].Name + '</div>';
                    OtherHtml += _html;

                } else {
                    //可以删除的
                    var _html = '<div class="border1" yhysbh="' + AllSelectedYHYSArry[i].BH + '" UpdateFlag="1" YHYSName="' + AllSelectedYHYSArry[i].Name + '" ><div class="border1_left" title="' + AllSelectedYHYSArry[i].Name + '">' + AllSelectedYHYSArry[i].Name + '</div><div class="border1_right cleacX">×</div></div>';
                    CanDeleteHtml += _html;
                }
                topYHYS += AllSelectedYHYSArry[i].Name + "、";
            }
        }
        $("#YHYSBox").append(OtherHtml);
        $("#YHYSBox").append(CanDeleteHtml);
        $(".YHYSSearchStr").attr("data-id", YHYSBHStr);

        $("#AddYHYS").attr("yhysbh", YHYSBHStr);
        $("#AddYHYS").attr("yhysname", YHYSNameStr);
        $("#AddYHYS").attr("yhysupdateflag", YHYSUpdateFlagStr);

        $("#yhys").attr("title", "");
        $("#yhys").text("有害因素：", "");

        if (topYHYS != "") {
            topYHYS = topYHYS.substring(0, topYHYS.length - 1);
            $("#yhys").attr("title", topYHYS);
            $("#yhys").text("有害因素：" + topYHYS);
        }

        //关闭弹窗
        lc.closeModal('#YHModal');
    });


    //hurm 20251009
    //有害因素弹窗 列表行点击事件 有害要素可以多选
    $(document).on("click", "#HZYSModal table tbody tr", function () {
        //var UpdateFlag = $(this).attr("UpdateFlag");//如果是不可选择的行，事件阻止
        //if (UpdateFlag == "0") {
        //    return false;
        //}
        var obj = $(this);
        var that = $(this).find("span");
        //var BH = that.attr("data-id");
        //var YHYSName = that.attr("data-text");


        ////获取到已选的有害因素（所有的 可以编辑和不可以编辑的）
        //var YHYSBHStr = "";//有害因素编号 多个#分隔
        //var YHYSNameStr = "";//有害因素名称 多个#分隔
        //var YHYSUpdateFlagStr = "";//有害因素能否删除标识（0不能删除 1可以删除） 多个#分隔

        //YHYSBHStr = $("#AddYHYS").attr("yhysbh");
        //YHYSNameStr = $("#AddYHYS").attr("yhysname");
        //YHYSUpdateFlagStr = $("#AddYHYS").attr("yhysupdateflag");

        //var YHYSArry = [];
        //if (YHYSBHStr != "" && YHYSNameStr != "" && YHYSUpdateFlagStr != "") {
        //    var BHArry = YHYSBHStr.split('#');
        //    var NameArry = YHYSNameStr.split('#');
        //    var FlagArry = YHYSUpdateFlagStr.split('#');
        //    for (var i = 0; i < BHArry.length; i++) {
        //        if (BHArry[i] != "" && NameArry[i] != "" && FlagArry[i] != "") {
        //            YHYSArry.push({ BH: BHArry[i], Name: NameArry[i], UpdateFlag: FlagArry[i] });
        //        }
        //    }
        //}


        var removeOrAddFlag = 0;//添加或移除（0移除 1添加）
        //判断选中状态
        if (that.hasClass("lcCheckBoxTrue")) {
            //当前是选中状态 (执行取消选中)
            that.removeClass('lcCheckBoxTrue').addClass("lcCheckBoxFalse");
            obj.removeClass("trActive")
            removeOrAddFlag = 0;
        } else {
            //当前是未选中状态 （执行选中）
            that.removeClass('lcCheckBoxFalse').addClass("lcCheckBoxTrue");
            obj.addClass("trActive")
            removeOrAddFlag = 1;
        }

        //var IsExsit = 0;//是否存在 1存在 0不存在
        //for (var i = 0; i < YHYSArry.length; i++) {
        //    if (BH == YHYSArry[i].BH && YHYSName == YHYSArry[i].Name) {
        //        IsExsit = 1;
        //    }
        //}
        //if (IsExsit == 1) {
        //    if (removeOrAddFlag == 0) {
        //        for (var i = 0; i < YHYSArry.length; i++) {
        //            if (BH == YHYSArry[i].BH && YHYSName == YHYSArry[i].Name) {
        //                YHYSArry.splice(i, 1);
        //            }
        //        }
        //    }
        //} else {
        //    if (removeOrAddFlag == 1) {
        //        //添加
        //        YHYSArry.push({ BH: BH, Name: YHYSName, UpdateFlag: "1" });
        //    }
        //}
        //YHYSBHStr = "";
        //YHYSNameStr = "";
        //YHYSUpdateFlagStr = "";

        //if (YHYSArry != null && YHYSArry.length > 0) {
        //    for (var i = 0; i < YHYSArry.length; i++) {
        //        if (YHYSArry[i].BH != "" && YHYSArry[i].Name != "" && YHYSArry[i].UpdateFlag != "") {
        //            YHYSBHStr += YHYSArry[i].BH + "#";
        //            YHYSNameStr += YHYSArry[i].Name + "#";
        //            YHYSUpdateFlagStr += YHYSArry[i].UpdateFlag + "#";
        //        }
        //    }
        //    $("#AddYHYS").attr("yhysbh", YHYSBHStr);
        //    $("#AddYHYS").attr("yhysname", YHYSNameStr);
        //    $("#AddYHYS").attr("yhysupdateflag", YHYSUpdateFlagStr);
        //    $(".YHYSSearchStr").attr("data-id", YHYSBHStr);
        //}
        //else {
        //    $("#AddYHYS").attr("yhysbh", "");
        //    $("#AddYHYS").attr("yhysname", "");
        //    $("#AddYHYS").attr("yhysupdateflag", "");
        //    $(".YHYSSearchStr").attr("data-id", "");
        //}
        ////allYHBtn();
    });


    //hurm 20251101
    // 方法2：获取所有勾选行的完整信息
    //function getSelectedHZYSRows() {
    //    var selectedRows = [];

    //    // 遍历#HZYSModalTable下的所有<tr>
    //    $('#HZYSModalTable tr').each(function () {
    //        // 定位当前行内的<span>（需确保name="checkbox"）
    //        var $checkbox = $(this).find('span[name="checkbox"]');

    //        // 检查<span>是否为“选中状态”（假设lcCheckBoxTrue表示选中）
    //        if ($checkbox.hasClass('lcCheckBoxTrue')) {
    //            // 获取data-id和data-text属性值
    //            var dataId = $checkbox.attr("data-id");  // 获取data-id
    //            var dataText = $checkbox.attr("data-text");  // 获取data-text
    //            var rowData = {
    //                hzysValue: dataId,
    //                textValue: dataText
    //            };
    //            selectedRows.push(rowData);
    //        }
    //    });

    //    return selectedRows;
    //}

    //hurm 20251009
    //有害因素弹窗 确定按钮事件
    $(document).on("click", "#SaveHZYSBtn", function () {
        //清空检索输入框
        $(".HZYSSearchStr").val("");
        //$("#YHYSBox").html(""); //清空页面有害因素数据

        //hurm 20251101
        var selectedRows = [];
        var hzysValues = []; // 存储所有hzysValue的数组
        var textValues = []; // 存储所有textValue的数组

        // 遍历#HZYSModalTable下的所有<tr>
        $('#HZYSModalTable tr').each(function () {
            var $checkbox = $(this).find('span[name="checkbox"]');
            if ($checkbox.hasClass('lcCheckBoxTrue')) {
                var dataId = $checkbox.attr("data-id");
                var dataText = $checkbox.attr("data-text");
                var rowData = {
                    hzysValue: dataId,
                    textValue: dataText
                };
                selectedRows.push(rowData);
                hzysValues.push(dataId); // 添加当前行的hzysValue到数组
                textValues.push(dataText); // 添加当前行的textValue到数组
            }
        });

        // 将数组用逗号分隔成字符串
        var hzysValueStr = hzysValues.join(','); // 所有hzysValue用逗号隔开的字符串
        var textValueStr = textValues.join(','); // 所有textValue用逗号隔开的字符串

        $("#HZYSText").attr("data-id", hzysValueStr);
        $("#HZYSText").text(textValueStr);

        //关闭弹窗
        lc.closeModal('#HZYSModal');
    });

    //体检建议弹窗中的查询  dengsp  20240701
    $("#TJJYSearchStr").click(function () {
        var TJJYSearchStr = $("#TJJYSearchStr").val();//检索输入框的值
        var YHYSBHArry = AllSelectedYHYSArry;
        GetJYList(TJJYSearchStr, YHYSBHArry);//加载建议列表数据
    });

    //体检建议弹窗 列表行点击事件 建议可以多选  dengsp  20240701
    $(document).on("click", "#JYModal table tbody tr", function () {
        var UpdateFlag = $(this).attr("UpdateFlag");//如果是不可选择的行，事件阻止
        if (UpdateFlag == "0") {
            return false;
        }
        var obj = $(this);
        var that = $(this).find("span");
        var BH = that.attr("data-id");
        var YHYSName = that.attr("data-text");


        //////获取到已选的建议（所有的 可以编辑和不可以编辑的）
        var YHYSBHStr = "";//建议编号 多个#分隔
        var YHYSNameStr = "";//建议名称 多个#分隔
        var YHYSUpdateFlagStr = "";//建议能否删除标识（0不能删除 1可以删除） 多个#分隔

        YHYSBHStr = $("#AddTJJY").attr("yhysbh");
        YHYSNameStr = $("#AddTJJY").attr("yhysname");
        YHYSUpdateFlagStr = $("#AddTJJY").attr("yhysupdateflag");

        var YHYSArry = [];


        if (YHYSBHStr != "" && YHYSNameStr != "" && YHYSUpdateFlagStr != "" && YHYSBHStr != null && YHYSNameStr != null && YHYSUpdateFlagStr != null) {
            var BHArry = YHYSBHStr.split('#');
            var NameArry = YHYSNameStr.split('#');
            var FlagArry = YHYSUpdateFlagStr.split('#');
            for (var i = 0; i < BHArry.length; i++) {
                if (BHArry[i] != "" && NameArry[i] != "" && FlagArry[i] != "") {
                    YHYSArry.push({ BH: BHArry[i], Name: NameArry[i], UpdateFlag: FlagArry[i] });
                }
            }
        }


        var removeOrAddFlag = 0;//添加或移除（0移除 1添加）
        //判断选中状态
        if (that.hasClass("lcCheckBoxTrue")) {
            //当前是选中状态 (执行取消选中)
            that.removeClass('lcCheckBoxTrue').addClass("lcCheckBoxFalse");
            obj.removeClass("trActive")
            removeOrAddFlag = 0;
        } else {
            //当前是未选中状态 （执行选中）
            that.removeClass('lcCheckBoxFalse').addClass("lcCheckBoxTrue");
            obj.addClass("trActive")
            removeOrAddFlag = 1;
        }

        var IsExsit = 0;//是否存在 1存在 0不存在
        for (var i = 0; i < YHYSArry.length; i++) {
            if (BH == YHYSArry[i].BH && YHYSName == YHYSArry[i].Name) {
                IsExsit = 1;
            }
        }
        if (IsExsit == 1) {
            if (removeOrAddFlag == 0) {
                for (var i = 0; i < YHYSArry.length; i++) {
                    if (BH == YHYSArry[i].BH && YHYSName == YHYSArry[i].Name) {
                        YHYSArry.splice(i, 1);
                    }
                }
            }
        } else {
            if (removeOrAddFlag == 1) {
                //添加
                YHYSArry.push({ BH: BH, Name: YHYSName, UpdateFlag: "1" });
            }
        }
        YHYSBHStr = "";
        YHYSNameStr = "";
        YHYSUpdateFlagStr = "";
        
        if (YHYSArry != null && YHYSArry.length > 0) {
            for (var i = 0; i < YHYSArry.length; i++) {
                if (YHYSArry[i].BH != "" && YHYSArry[i].Name != "" && YHYSArry[i].UpdateFlag != "") {
                    YHYSBHStr += YHYSArry[i].BH + "#";
                    YHYSNameStr += YHYSArry[i].Name + "#";
                    YHYSUpdateFlagStr += YHYSArry[i].UpdateFlag + "#";
                }
            }
            $("#AddTJJY").attr("yhysbh", YHYSBHStr);
            $("#AddTJJY").attr("yhysname", YHYSNameStr);
            $("#AddTJJY").attr("yhysupdateflag", YHYSUpdateFlagStr);
            $(".TJJYSearchStr").attr("data-id", YHYSBHStr);
        }
        else {
            $("#AddTJJY").attr("yhysbh", "");
            $("#AddTJJY").attr("yhysname", "");
            $("#AddTJJY").attr("yhysupdateflag", "");
            $(".TJJYSearchStr").attr("data-id", "");
        }
        //allYHBtn();
    });


    /////2024年7月1日  dengsp   确定按钮事件 
    $(document).on("click", "#SaveTJJYBtn", function () {
        //清空检索输入框
        $(".YHYSSearchStr").val("");
        $("#HandlingOpinions").html(""); //清空页面有害因素数据


        //获取到已选的建议（所有的 可以编辑和不可以编辑的）
        var YHYSBHStr = "";//建议编号 多个#分隔
        var YHYSNameStr = "";//建议名称 多个#分隔
        var YHYSUpdateFlagStr = "";//建议能否删除标识（0不能删除 1可以删除） 多个#分隔

        YHYSBHStr = $("#AddTJJY").attr("yhysbh");
        YHYSNameStr = $("#AddTJJY").attr("yhysname");
        YHYSUpdateFlagStr = $("#AddTJJY").attr("yhysupdateflag");

        var YHYSArry = [];
        if (YHYSBHStr != "" && YHYSNameStr != "" && YHYSUpdateFlagStr != "" && YHYSBHStr != null && YHYSNameStr != null && YHYSUpdateFlagStr != null) {
            var BHArry = YHYSBHStr.split('#');
            var NameArry = YHYSNameStr.split('#');
            var FlagArry = YHYSUpdateFlagStr.split('#');
            for (var i = 0; i < BHArry.length; i++) {
                if (BHArry[i] != "" && NameArry[i] != "" && FlagArry[i] != "") {
                    YHYSArry.push({ BH: BHArry[i], Name: NameArry[i], UpdateFlag: FlagArry[i] });
                }
            }
        }
        AllSelectedTJJYArry = [];
        AllSelectedTJJYArry = YHYSArry;


        //获取已选的建议
        var CanDeleteHtml = '';//能删除的（看具体需要，解决排序问题 先排能删除的，后排不能删除的，或其它）
        var OtherHtml = '';//不能删除的
        var topYHYS = "";//头像旁边的有害因素

        OtherText = "";
        if (AllSelectedTJJYArry != null && AllSelectedTJJYArry.length > 0) {
            for (var i = 0; i < AllSelectedTJJYArry.length; i++) {
                if (AllSelectedTJJYArry[i].UpdateFlag == "0") {
                    //不可删除的
                    var _html = '<div class="border1" yhysBH="' + AllSelectedTJJYArry[i].BH + '" title="' + AllSelectedTJJYArry[i].Name + '"  UpdateFlag="0"  YHYSName="' + AllSelectedTJJYArry[i].Name + '" >' + AllSelectedTJJYArry[i].Name + '</div>';
                    OtherHtml += _html;
                    OtherText += AllSelectedTJJYArry[i].Name + "\n"; //huangl 202401028
                } else {
                    //可以删除的
                    var _html = '<div class="border1" yhysbh="' + AllSelectedTJJYArry[i].BH + '" UpdateFlag="1" YHYSName="' + AllSelectedTJJYArry[i].Name + '" ><div class="border1_left" title="' + AllSelectedTJJYArry[i].Name + '">' + AllSelectedTJJYArry[i].Name + '</div><div class="border1_right cleacX" id="addjybtn">×</div></div>';
                    CanDeleteHtml += _html;
                    OtherText += AllSelectedTJJYArry[i].Name + "\n"; //huangl 202401028
                }
                topYHYS += AllSelectedTJJYArry[i].Name + "、";
            }
        }

        //2024年7月4日 dengsp
        //$("#HandlingOpinions").append(OtherHtml);
        var OpinionsText = $("#HandlingOpinions").val();
        //OtherText = OtherText.substring(0, OtherText.length-1);
        if (IsEmpty == false) {
            $("#HandlingOpinions").val(OpinionsText + "\n" + OtherText);//huangl 202401028
        }
        else {
            if (OpinionsText != "") {
                $("#HandlingOpinions").val(OpinionsText + "\n" + OtherText);
            } else {
                $("#HandlingOpinions").val(OtherText);
            }

        }

        //$("#HandlingOpinions").append(CanDeleteHtml);
        $(".YHYSSearchStr").attr("data-id", YHYSBHStr);

        $("#AddTJJY").attr("yhysbh", YHYSBHStr);
        $("#AddTJJY").attr("yhysname", YHYSNameStr);
        $("#AddTJJY").attr("yhysupdateflag", YHYSUpdateFlagStr);

        $("#yhys").attr("title", "");
        $("#yhys").text("建议：", "");

        if (topYHYS != "") {
            topYHYS = topYHYS.substring(0, topYHYS.length - 1);
            $("#yhys").attr("title", topYHYS);
            $("#yhys").text("建议：" + topYHYS);
        }

        //关闭弹窗
        lc.closeModal('#JYModal');
    });

    //dengsp  2025年3月3日 删除建议
    $(document).on("click", "#DelectTJJYBtn", function () {
            //清空检索输入框
            //$("#TJJYModalTable table").html('');
            $(".YHYSSearchStr").val("");
            $("#HandlingOpinions").html(""); //清空页面有害因素数据
            //获取到已选的建议（所有的 可以编辑和不可以编辑的）
            var YHYSBHStr1 = "";//建议编号 多个#分隔
            var YHYSNameStr1 = "";//建议名称 多个#分隔
            var YHYSUpdateFlagStr1 = "";//建议能否删除标识（0不能删除 1可以删除） 多个#分隔
            var arr = new Array();
            
            //var that = $(this).find("span");
            //var BH = that.attr("data-id");
            //YHYSUpdateFlagStr = $("#AddTJJY").attr("yhysupdateflag");
            
            YHYSBHStr = $("#AddTJJY").attr("yhysbh");
            YHYSNameStr = $("#AddTJJY").attr("yhysname");
            YHYSUpdateFlagStr = $("#AddTJJY").attr("yhysupdateflag");
        
            var YHYSArry = [];
            if (YHYSBHStr != "" && YHYSNameStr  != "" && YHYSUpdateFlagStr != "" && YHYSBHStr != null && YHYSNameStr != null && YHYSUpdateFlagStr != null) {
                var BHArry = YHYSBHStr.split('#');
                var NameArry = YHYSNameStr.split('#');
                var FlagArry = YHYSUpdateFlagStr.split('#');
                for (var i = 0; i < BHArry.length; i++) {
                    if (FlagArry[i] == "1") {
                        YHYSArry.push({ BH: BHArry[i], Name: NameArry[i], UpdateFlag: FlagArry[i] });
                    }
                }
                //YHYSArry.push({ BH: BHArry[i], Name: NameArry[i], UpdateFlag: FlagArry[i] });
            }
            AllSelectedTJJYArry = [];
            AllSelectedTJJYArry = YHYSArry;
     
            $.ajax({
                type: "post",
                url: "InformationAudit.ashx",
                data: {
                    "dataType": "GetDelectJYList",
                    "BH": JSON.stringify( YHYSArry)
                },
                dataType: "json",
                async: false,
                success: function (data) {
                    if (data['RetCode'] == "1") {
                        lc.layMsg("删除成功");
                        ///////////////////2025年3月5日 dengsp
                        $(".YHYSSearchStr").val("");
                        //已评价不能操作 
                        if (g_sumover == "1") {
                            return false;
                        }
                        if (g_tjbh == "" | g_tjcs == "") {
                            lc.layMsg("请先选择人员");
                            return false;
                        }

                        //获取到已选的建议（所有的 可以编辑和不可以编辑的）
                        var YHYSBHStr = "";//建议编号 多个#分隔
                        var YHYSNameStr = "";//建议名称 多个#分隔
                        var YHYSUpdateFlagStr = "";//建议能否删除标识（0不能删除 1可以删除） 多个#分隔

                        YHYSBHStr = $("#AddTJJY").attr("yhysbh");
                        YHYSNameStr = $("#AddTJJY").attr("yhysname");
                        YHYSUpdateFlagStr = $("#AddTJJY").attr("yhysupdateflag");

                        var YHYSArry = [];
                        if (YHYSBHStr != "" && YHYSNameStr != "" && YHYSUpdateFlagStr != "" && YHYSBHStr != undefined && YHYSNameStr != undefined && YHYSUpdateFlagStr != undefined) {
                            var BHArry = YHYSBHStr.split('#');
                            var NameArry = YHYSNameStr.split('#');
                            var FlagArry = YHYSUpdateFlagStr.split('#');
                            for (var i = 0; i < BHArry.length; i++) {
                                if (BHArry[i] != "" && NameArry[i] != "" && FlagArry[i] != "") {
                                    YHYSArry.push({ BH: BHArry[i], Name: NameArry[i], UpdateFlag: FlagArry[i] });
                                }
                            }
                        }
                        //获取已选的编号
                        var YHYSBHArry = YHYSArry;
                        GetJYList("", YHYSBHArry);//加载建议列表数据
                        setTableBg();
                        lc.openModal('#JYModal');
                        ////////////////////////////////////////////////

                    } else {
                        lc.layMsg("删除失败" + data['RetMsg'])
                    }
                }
            });      
      });



    /////////////////////////

    //有害因素弹窗 取消按钮事件 
    $(document).on("click", "#SaveYHYSBtnReset", function () {
        //清空检索输入框
        $(".YHYSSearchStr").val("");
        $("#YHYSBox").html(""); //清空页面有害因素数据

        var YHYSBHStr = "";//有害因素编号 多个#分隔
        var YHYSNameStr = "";//有害因素名称 多个#分隔
        var YHYSUpdateFlagStr = "";//有害因素能否删除标识（0不能删除 1可以删除） 多个#分隔

        //获取已选的有害因素 
        var CanDeleteHtml = '';//能删除的（看具体需要，解决排序问题 先排能删除的，后排不能删除的，或其它）
        var OtherHtml = '';//不能删除的

        if (AllSelectedYHYSArry != null && AllSelectedYHYSArry.length > 0) {
            for (var i = 0; i < AllSelectedYHYSArry.length; i++) {
                YHYSBHStr += AllSelectedYHYSArry[i].BH + "#";
                YHYSNameStr += AllSelectedYHYSArry[i].Name + "#";
                YHYSUpdateFlagStr += AllSelectedYHYSArry[i].UpdateFlag + "#";
                if (AllSelectedYHYSArry[i].UpdateFlag == "0") {
                    //不可删除的
                    var _html = '<div class="border1" yhysBH="' + AllSelectedYHYSArry[i].BH + '" title="' + AllSelectedYHYSArry[i].Name + '"  UpdateFlag="0"  YHYSName="' + AllSelectedYHYSArry[i].Name + '" >' + AllSelectedYHYSArry[i].Name + '</div>';
                    OtherHtml += _html;

                } else {
                    //可以删除的
                    var _html = '<div class="border1" yhysbh="' + AllSelectedYHYSArry[i].BH + '" UpdateFlag="1" YHYSName="' + AllSelectedYHYSArry[i].Name + '" ><div class="border1_left" title="' + AllSelectedYHYSArry[i].Name + '">' + AllSelectedYHYSArry[i].Name + '</div><div class="border1_right cleacX">×</div></div>';
                    CanDeleteHtml += _html;
                }
            }
        }
        $("#YHYSBox").append(OtherHtml);
        $("#YHYSBox").append(CanDeleteHtml);
        $(".YHYSSearchStr").attr("data-id", YHYSBHStr);
        $("#AddYHYS").attr("yhysbh", YHYSBHStr);
        $("#AddYHYS").attr("yhysname", YHYSNameStr);
        $("#AddYHYS").attr("yhysupdateflag", YHYSUpdateFlagStr);
        //关闭弹窗
        lc.closeModal('#YHModal');
    });

    //烟酒史 单选添加事件
    $(".jjsBox span").click(function () {
        if (g_auditStatus == "1") {
            //已审核
            return false;
        }
        if (g_sumover == "1") {
            //已评价
            return false;
        }
        that = $(this);
        if (that.hasClass('lcRadioFalse')) {
            that.removeClass('lcRadioFalse').addClass("lcRadioTrue")
            that.parents().siblings("label").find("span").removeClass('lcRadioTrue').addClass("lcRadioFalse");
        }
    });

    //是否痊愈点击
    $(document).on("click", ".SFQY span", function () {
        if (g_auditStatus == "1") {
            //已审核
            return false;
        }
        if (g_sumover == "1") {
            //已评价
            return false;
        }
        if ($(this).hasClass("clickClass")) {
            $(".SFQY span").removeClass("lcRadioTrue").addClass("lcRadioFalse");
            $(this).removeClass("lcRadioFalse").addClass("lcRadioTrue");
        }
    });

    //-------------------职业史相关begin--------------------------------------
    //点击 “添加职业史”
    $(".zyBtn").click(function () {
        $(".YHYSSearchStr").val("");
        if (g_auditStatus == "1") {
            return false;
        }
        if (g_sumover == "1") {
            return false;
        }
        //打开弹窗
        lc.openModal('#ZYModal');
        clearZYS_seachInput()

        $("#txtSearchCJ").val("")
        $("#startDate").val("");
        $("#endDate").val("");

        //$(".workPlace").val("");//2024年8月12日 dengsp
        $(".workPlace").val($("#DWMC").val());
        //$(".workPlace").attr("data-id", $("#DWMC").attr("data-id"));
        //$("#gzdw").text($("#DWMC").val());
        //$("#gzdw").attr("data-id", $("#DWMC").attr("data-id"));
        

        //$("#ZYSCJ").text("") //车间
        //$("#ZYSCJ").attr("data-id", "");//2024年8月12日 dengsp
        $("#ZYSCJ").text($("#CJText").text());
        $("#ZYSCJ").attr("data-id", $("#CJText").attr("data-id"));

        //$("#ZYSGZ").text("") //工种txtSearchGZ
        //$("#ZYSGZ").attr("data-id", "");//2024年8月12日 dengsp
        $("#ZYSGZ").text($("#GZText").text());
        $("#ZYSGZ").attr("data-id", $("#GZText").attr("data-id"));

        $("#ZYSFHCS").text("") //防护措施
        $("#ZYSFHCS").attr("data-id", "");
        
        // 修改 20260505 hjt 添加职业史时自动带入基本信息的有害因素、工种、总工龄，终止时间为当前时间，根据工龄反推起始时间
        // 有害因素
        var yhysText = $("#yhys").text().replace("有害因素：", "");
        $("#ZYSYHYS").val(yhysText);
        // 工龄年（总工龄）
        var zgl = $("#ZGL_N").val();
        $(".workeYears").val(zgl);
        // 工龄月
        var zglMonth = $("#ZGL_Y").val();
        $(".workeMomse").val(zglMonth);
        // 终止时间为当前日期
        var now = new Date();
        var nowStr = now.getFullYear() + '-' + ((now.getMonth() + 1).toString().padStart(2, '0')) + '-' + (now.getDate().toString().padStart(2, '0'));
        $("#endDate").val(nowStr);
        // 起始时间 = 终止时间 - 工龄（年、月）
        var start = new Date(now);
        var glYear = parseInt(zgl) || 0;
        var glMonth = parseInt(zglMonth) || 0;
        start.setFullYear(start.getFullYear() - glYear);
        start.setMonth(start.getMonth() - glMonth);
        var startStr = start.getFullYear() + '-' + ((start.getMonth() + 1).toString().padStart(2, '0')) + '-' + (start.getDate().toString().padStart(2, '0'));
        $("#startDate").val(startStr);
        // 修改 20260505 hjt end

        //定位当前操作为“添加”(actionType 0添加 1编辑) 
        $("#SaveZYS").attr("actionType", "0");//定位操作为添加
        var index = $("#ZyS .ZyTable tr").length;//新增当前行的序号 （0开始的计数）
        $("#SaveZYS").attr("index", index);
        $("#SaveZYS").attr("data-id", "0");

        $("#SaveZYS").attr("yhysBH", "");
        $("#SaveZYS").attr("yhysName", "");

        GetZYSCJList("");
        GetZYSGZList("");
        GetZYSFHCSList("");
        GetZYSYHYSList("");
        setTableBg();
        $("#ZYModal .title").text("添加职业史");

        // lc.openModal("#ZYModal");
    });

    //点击触发默认初始化数据 防护措施-车间-工种
    $(document).on("click", ".selectedBox .selected", function () {
        if ($(this).find("span").attr("id") == "ZYSFHCS") { GetZYSFHCSList(""); }
        if ($(this).find("span").attr("id") == "ZYSGZ") { GetZYSGZList(""); }
        if ($(this).find("span").attr("id") == "ZYSCJ") { GetZYSCJList("");; }
    })

    //职业史 有害因素 table 行点击
    $(document).on("click", "#ZYSYHYSTable tr", function () {
        var obj = $(this).find("span");
        var BH = obj.attr("data-id");
        var YHYSName = obj.attr("data-name");

        //获取到已选的有害因素
        var YHYSBHStr = "";//有害因素编号 多个#分隔
        var YHYSNameStr = "";//有害因素名称 多个#分隔 

        YHYSBHStr = $("#SaveZYS").attr("yhysbh");
        YHYSNameStr = $("#SaveZYS").attr("yhysname");
        YHYSBHStr = YHYSBHStr == null ? "" : YHYSBHStr;
        YHYSBHStr = YHYSBHStr == undefined ? "" : YHYSBHStr;
        YHYSNameStr = YHYSNameStr == null ? "" : YHYSNameStr;
        YHYSNameStr = YHYSNameStr == undefined ? "" : YHYSNameStr;

        var YHYSArry = [];
        if (YHYSBHStr != "" && YHYSNameStr != "") {
            var BHArry = YHYSBHStr.split(',');
            var NameArry = YHYSNameStr.split('#');
            for (var i = 0; i < BHArry.length; i++) {
                if (BHArry[i] != "" && NameArry[i] != "") {
                    YHYSArry.push({ BH: BHArry[i], Name: NameArry[i] });
                }
            }
        }

        var removeOrAddFlag = 0;//添加或移除（0移除 1添加）
        if (obj.hasClass("lcCheckBoxTrue")) {
            //当前是选中状态 (执行取消选中)
            obj.removeClass('lcCheckBoxTrue').addClass("lcCheckBoxFalse");
            removeOrAddFlag = 0;
        } else {
            //当前是未选中状态 （执行选中）
            obj.removeClass('lcCheckBoxFalse').addClass("lcCheckBoxTrue");
            removeOrAddFlag = 1;
        }


        var IsExsit = 0;//是否存在 1存在 0不存在
        for (var i = 0; i < YHYSArry.length; i++) {
            if (BH == YHYSArry[i].BH && YHYSName == YHYSArry[i].Name) {
                IsExsit = 1;
            }
        }
        if (IsExsit == 1) {
            if (removeOrAddFlag == 0) {
                for (var i = 0; i < YHYSArry.length; i++) {
                    if (BH == YHYSArry[i].BH && YHYSName == YHYSArry[i].Name) {
                        YHYSArry.splice(i, 1);
                    }
                }
            }
        } else {
            if (removeOrAddFlag == 1) {
                //添加
                YHYSArry.push({ BH: BH, Name: YHYSName, UpdateFlag: "1" });
            }
        }


        YHYSBHStr = "";
        YHYSNameStr = "";
        var YHYSNameText = "";
        if (YHYSArry != null && YHYSArry.length > 0) {
            for (var i = 0; i < YHYSArry.length; i++) {
                if (YHYSArry[i].BH != "" && YHYSArry[i].Name != "") {
                    YHYSBHStr += YHYSArry[i].BH + ",";
                    YHYSNameStr += YHYSArry[i].Name + "#";
                    YHYSNameText += YHYSArry[i].Name + "、";
                }
            }
            $("#SaveZYS").attr("yhysbh", YHYSBHStr);
            $("#SaveZYS").attr("yhysname", YHYSNameStr);
            if (YHYSNameStr != "") {
                YHYSNameStr = YHYSNameStr.substring(0, YHYSNameStr.length - 1);
                YHYSNameText = YHYSNameText.substring(0, YHYSNameText.length - 1);
            }
            if (YHYSBHStr != "") {
                YHYSBHStr = YHYSBHStr.substring(0, YHYSBHStr.length - 1);
            }
            $("#ZYSYHYS").val(YHYSNameText);
            $("#ZYSYHYS").attr("title", YHYSNameText);
            $("#ZYSYHYS").attr("yhysBH", YHYSBHStr);
        } else {
            $("#SaveZYS").attr("yhysbh", "");
            $("#SaveZYS").attr("yhysname", "");
            $("#ZYSYHYS").val("");
            $("#ZYSYHYS").attr("title", "");
            $("#ZYSYHYS").attr("yhysBH", "");
        }
    })

    //编辑
    $(".zyMainTable").on("click", ".zyEdite", function () {
        var index = $(this).attr("index");
        $("#ZYModal .title").text("编辑职业史");
        if (g_auditStatus == "1") {
            //已审核
            return false;
        }
        if (g_sumover == "1") {
            //已评价
            return false;
        }
        //定位当前操作为“添加”(actionType 0添加 1编辑) 
        $("#SaveZYS").attr("actionType", "1");//定位操作为编辑
        var dataId = $(this).attr("data-id");//0表示新添加的行 否则是读取的新数据 
        $("#SaveZYS").attr("dataId", dataId);
        $("#SaveZYS").attr("index", index);

        $("#startDate").val("");
        $("#endDate").val("");
        $(".workPlace").val("");
        $("#ZYSCJ").text("") //车间
        $("#ZYSCJ").attr("data-id", "");
        $("#ZYSGZ").text("") //工种
        $("#ZYSGZ").attr("data-id", "");
        $("#ZYSFHCS").text("") //防护措施
        $("#ZYSFHCS").attr("data-id", "");
        $("#ZYSYHYS").val("");//有害因素
        $(".workeYears").val("");//工龄年
        $(".workeMomse").val("");//工龄年
        lc.openModal('#ZYModal');


        //赋值
        $(".startDate").val($(this).parent().parent().find("td:eq(0)").text())//起始时间
        $(".endDate").val($(this).parent().parent().find("td:eq(1)").text())//终止时间
        $(".workPlace").val($(this).parent().parent().find("td:eq(2)").text())//工作单位
        $(".workshop").text($(this).parent().parent().find("td:eq(3)").text())//车间
        $(".workType").text($(this).parent().parent().find("td:eq(4)").text())//工种


        var yhysBH = $(this).parent().parent().find("td:eq(5)").attr("yhysBH");//多个逗号分隔
        yhysBH = yhysBH == null ? "" : yhysBH;
        yhysBH = yhysBH == undefined ? "" : yhysBH;
        var yhysName = $(this).parent().parent().find("td:eq(5)").attr("yhysName");//多个、号分隔
        yhysName = yhysName == null ? "" : yhysName;
        yhysName = yhysName == undefined ? "" : yhysName;
        var yhysNameStr = "";
        var yhysNameText = "";
        if (yhysName != "") {
            var yhysNameArry = yhysName.split('、');
            for (var i = 0; i < yhysNameArry.length; i++) {
                if (yhysNameArry[i] != "") {
                    yhysNameStr += yhysNameArry[i] + "#";
                    yhysNameText += yhysNameArry[i] + "、";
                }
            }
            yhysNameStr = yhysNameStr.substring(0, yhysNameStr.length - 1);
            yhysNameText = yhysNameText.substring(0, yhysNameText.length - 1);
        }

        $("#ZYSYHYS").val(yhysNameText);
        $("#ZYSYHYS").attr("title", yhysNameText);
        $("#ZYSYHYS").attr("yhysBH", yhysBH);

        $("#SaveZYS").attr("yhysbh", yhysBH);
        $("#SaveZYS").attr("yhysname", yhysNameStr);

        GetZYSYHYSList("");
        setTableBg();
        $(".fhcs").text($(this).parent().parent().find("td:eq(6)").text())//防护措施
        var tdDate = $(this).parent().parent().find("td:eq(7)").text();
        if (tdDate != 0) {
            var year = tdDate.split("年");
            var mose = year[1].split("月");
            $(".workeYears").val(year[0])//工龄/年
            $(".workeMomse").val(mose[0])//工龄/月 
        }
    });

    //添加(编辑)职业史 确定按钮
    $("#SaveZYS").click(function () {
        var date = new Date();
        var yy = date.getFullYear().toString();
        var mm = (date.getMonth() + 1).toString();
        var dd = date.getDate().toString();
        var today = yy + "-" + mm + "-" + dd;

        $(".ZYS .zyBtn").attr("updateflag", "1");
        //定位操作类型 
        var actionType = $(this).attr("actionType");//0添加 1编辑
        var dataId = $(this).attr("data-id");//0表示新添加的行 
        var index = $(this).attr("index");//行号


        var startDate = $("#startDate").val();//起始时间
        var endDate = $("#endDate").val();//终止时间
        var workPlace = $(".workPlace").val();//工作单位
        var workshop = $("#ZYSCJ").text();//车间
        var workType = $("#ZYSGZ").text();//工种 
        var yhysBH = $("#ZYSYHYS").attr("yhysBH");//有害因素编号（多个逗号分隔）
        var yhysName = $("#ZYSYHYS").val();//有害因素名称(多个顿号分隔)

        var protect = $("#ZYSFHCS").text();//防护措施
        var workeYears = $(".workeYears").val();//工龄/年
        var workeMomse = $(".workeMomse").val();//工龄/月

        if (yhysBH == "" | yhysBH == undefined) {
            lc.layMsg("“有害因素”不能为空");
            return false;
        }

        if (startDate == "" | startDate == undefined) {
            lc.layMsg("“起始时间”不能为空");
            return false;
        }
        if (endDate == "" | endDate == undefined) {
            lc.layMsg("“终止时间”不能为空");
            return false;
        }
        //起始时间不能为当天及以后的时间！
        if (startDate >= today) {
            lc.layMsg("起始时间不能设置为当天及以后的时间！");
            return false;
        }
        //终止时间不能设置为当天以后的时间！
        if (endDate > today) {
            lc.layMsg("终止时间不能设置为当天以后的时间！");
            return false;
        }
        if (startDate >= endDate) {
            lc.layMsg("终止时间不能小于或等于起始时间！");
            return false;
        }
        $("#JHRQ").val(startDate);//hurm 20250813

        var glText = "";
        if (workeYears == "" && workeMomse == "") {
            glText = 0;
        } else if (workeYears == "") {
            glText = "0年" + workeMomse + "月"
        } else if (workeMomse == "") {
            glText = workeYears + "年0月"
        } else {
            glText = workeYears + "年" + workeMomse + "月"
        }
        if (actionType == "0") {
            //当前是 添加 操作   
            var htmlDate = ''
            htmlDate += '<tr index="' + index + '">'
            htmlDate += '<td style="width:6%">' + startDate + '</td>';
            htmlDate += '<td style="width:6%">' + endDate + '</td>';
            htmlDate += '<td style="width:17%;" class="textLef">' + workPlace + '</td>';
            htmlDate += '<td style="width:6%;" class="textLef">' + workshop + '</td>';
            htmlDate += '<td style="width:6%;" class="textLef">' + workType + '</td>';

            if (yhysName != "" && yhysName != undefined && yhysName != null) {
                if (yhysName.length > 18) {
                    htmlDate += '<td style="width:17%;" class="textLef" yhysBH="' + yhysBH + '" YHYSName="' + yhysName + '" title="' + yhysName + '" >' + yhysName.substring(0, 18) + '...' + '</td>';
                } else {
                    htmlDate += '<td style="width:17%;" class="textLef" yhysBH="' + yhysBH + '" YHYSName="' + yhysName + '" title="' + yhysName + '" >' + yhysName + '</td>';
                }
            } else {
                htmlDate += '<td style="width:17%;" class="textLef" yhysBH="' + yhysBH + '"  YHYSName="' + yhysName + '" title="' + yhysName + '" >' + yhysName + '</td>';
            }

            htmlDate += '<td style="width:11%;" class="textLef">' + protect + '</td>';
            htmlDate += '<td style="width:5%" class="textLef">' + glText + '</td>';
            htmlDate += '<td style="width: 9%;" class="JYTd tdNone">';
            htmlDate += '<a class="blue zyEdite" index="' + index + '" data-id="' + dataId + '">编辑</a>';
            htmlDate += '<a class="red zyRemove" index="' + index + '" data-id="' + dataId + '">删除</a>';
            htmlDate += '</td>';
            htmlDate += '</tr>';
            $("#ZyS .ZyTable").append(htmlDate);
        }
        else {
            //当前是 编辑 操作  
            $("#ZyS .ZyTable").find("tr").eq(index).find("td:eq(0)").text($(".startDate").val());//起始时间
            $("#ZyS .ZyTable").find("tr").eq(index).find("td:eq(1)").text($(".endDate").val());//终止时间
            $("#ZyS .ZyTable").find("tr").eq(index).find("td:eq(2)").text($(".workPlace").val());//工作单位
            $("#ZyS .ZyTable").find("tr").eq(index).find("td:eq(3)").text($("#ZYSCJ").text());//车间
            $("#ZyS .ZyTable").find("tr").eq(index).find("td:eq(4)").text($("#ZYSGZ").text());//工种 

            if (yhysName != "" && yhysName != undefined) {
                if (yhysName.length > 18) {
                    $("#ZyS .ZyTable").find("tr").eq(index).find("td:eq(5)").text(yhysName.substring(0, 18) + '...');//有害因素名称 
                    $("#ZyS .ZyTable").find("tr").eq(index).find("td:eq(5)").attr("title", yhysName);
                } else {
                    $("#ZyS .ZyTable").find("tr").eq(index).find("td:eq(5)").attr("title", yhysName);
                    $("#ZyS .ZyTable").find("tr").eq(index).find("td:eq(5)").text(yhysName);//有害因素名称 
                }
            } else {
                $("#ZyS .ZyTable").find("tr").eq(index).find("td:eq(5)").attr("title", yhysName);
            }

            $("#ZyS .ZyTable").find("tr").eq(index).find("td:eq(5)").attr("yhysBH", yhysBH);//有害因素编号 
            $("#ZyS .ZyTable").find("tr").eq(index).find("td:eq(5)").attr("YHYSName", yhysName);//有害因素名称 
            $("#ZyS .ZyTable").find("tr").eq(index).find("td:eq(6)").text(protect);//防护措施

            $("#ZyS .ZyTable").find("tr").eq(index).find("td:eq(7)").text(glText);
        }
        //关闭弹窗
        lc.closeModal('#ZYModal')

        //获取职业史最小的开始日期给到 接害日期
        setZYS_JHRQ();

        //清空 车间-工种-防护措施检索框
        clearZYS_seachInput()
    })

    //获取职业史最小的开始日期给到 接害日期   windsurf syf 20260510
    function setZYS_JHRQ() {

        //职业史
        var ZYSList = [];
        $("#ZyS .daBox tr").each(function () {
            var QSRQ = $(this).find("td").eq(0).text();//起始日期
            QSRQ == null ? "" : QSRQ;
            ZYSList.push({ QSRQ: QSRQ });
        });

        //查找最小的起始日期 windsurf syf 20260510
        if (ZYSList.length > 0) {
            var minDate = null;
            for (var i = 0; i < ZYSList.length; i++) {
                var qsrq = ZYSList[i].QSRQ;
                if (qsrq != null && qsrq != "") {
                    var currentDate = new Date(qsrq);
                    if (minDate == null || currentDate < minDate) {
                        minDate = currentDate;
                    }
                }
            }
            //设置接害日期 windsurf syf 20260510
            if (minDate != null) {
                var formattedDate = minDate.getFullYear() + '-' +
                    ('0' + (minDate.getMonth() + 1)).slice(-2) + '-' +
                    ('0' + minDate.getDate()).slice(-2);
                $("#JHRQ").val(formattedDate);
            }
        }

    }

    //删除tr
    $(".zyMainTable").on("click", ".zyRemove", function (e) {
        if (g_auditStatus == "1") {
            //已审核
            return false;
        }
        if (g_sumover == "1") {
            return false;
        }
        $("#surBtnRemo").attr("DeleteType", "TJZYBSTable");//定位当前删除操作的类型 
        lc.openModal("#RemoveModal")
        remoInd = $(this).parent().parent().index(); //指定当前删除的行
    });

    //删除弹窗 确定按钮
    $("#surBtnRemo").click(function () {
        var ActionType = $(this).attr("DeleteType");//删除类型
        if (ActionType == "TJZYBSTable") {
            $("#ZyS").find("tr").eq(remoInd).remove();
            lc.closeModal("#RemoveModal");
        }
    });

    //删除弹窗 取消按钮
    $("#reset").click(function () {
        if (RemoveTypeName == "TJZYBSTable") {
            remoInd = "";
            lc.closeModal("#RemoveModal")
        }
        lc.closeModal("#RemoveModal")
    });

    //清空 车间-工种-防护措施检索框
    function clearZYS_seachInput() {
        $("#xtSearchCJ").val("")
        $("#txtSearchGZ").val("")
        $("#txtSearchFHCS").val("")
    }
    //关闭职业史弹窗
    closeZYS_modal()
    function closeZYS_modal() {
        $(document).on("click", "#ZYModal .closeZYS_modal", function () {
            clearZYS_seachInput()
            lc.closeModal('#ZYModal')
        })
    }

    //-------------------职业史相关end--------------------------------------


    /**程度点击事件 */
    //程度 无"-" 偶有以"±",较轻以"+",中等以"++",明显以"+++"表示.
    var degreeArry = ["-", "±", "+", "++", "+++"];
    $(document).on("click", "#tableContentZZ .prev", function () {
        if (g_auditStatus == "1") {
            //已审核
            return false;
        }
        if (g_sumover == "1") {
            //已评价
            return false;
        }
        var cd = $(this).parent().parent().find(".degree").html();
        //var index = degreeArry.indexOf(cd);//IE 不支持
        var index = $.inArray(cd, degreeArry);
        if (index > 0) {
            index--;
            $(this).parent().parent().find(".degree").html(degreeArry[index]);
        }
        g_zzUpateFlag = "1";
    });

    $(document).on("click", "#tableContentZZ .next", function () {
        if (g_auditStatus == "1") {
            //已审核
            return false;
        }
        if (g_sumover == "1") {
            //已评价
            return false;
        }
        var cd = $(this).parent().parent().find(".degree").html();
        //var index = degreeArry.indexOf(cd);
        var index = $.inArray(cd, degreeArry);
        if (index >= 0 && index < 4) {
            index++;
            $(this).parent().parent().find(".degree").html(degreeArry[index]);
        }
        g_zzUpateFlag = "1";
    });

    //症状出现时间点击
    $(document).on("click", "#tableContentZZ .AppearDate", function () {
        WdatePicker({
            lang: 'auto',
            dateFmt: 'yyyy-MM-dd',
            maxDate: '%y-%M-%d', //最大日期（当前时间）
            readOnly: true
        })
    })

    //报告预览
    $(".BGYL").click(function () {
        //未审核 不能操作
        if (g_auditStatus == "0") {
            return false;
        }
        //未评价完成不能操作 
        if (g_sumover == "1") {
            ReportPreview();
        }
    });


    //历次结论对比弹窗
    $(".liciJL").click(function () {
        GetLCJLDBList();
    });

    //明细结果 打开弹窗 
    $(".mxjg").click(function () {
        GetMXJG_XMList();
    })
    //明细结果左边Nar点击添加类blue
    $(".ulClick").on("click", "li", function () {
        $(this).siblings('li').removeClass('lihover');
        $(this).addClass('lihover');
        var index = $(this).attr("index");
        //$("#MXJGModal .itemRight .tableContent").css("display", "none");
        $("#MXJGModal .itemRight .tableContent").eq(index).css("display", "block").siblings(".tableContent").css("display", "none");
    })

    //未检项目 打开弹窗
    $(".wcBtn").click(function () {
        GetWJXMList();
    });

    //审核按钮 取消审核 或审核通过
    $("#ShenHe").click(function () {
        if (g_sumover == "1") {
            //已评价
            return false;
        }
        if (g_tjbh == "" | g_tjcs == "") {
            lc.layMsg("请先选择人员");
            return false;
        }
        var SHBtnVal = $(this).html();
        var AuditStatus = SHBtnVal == "审核" ? "1" : "0";

        if (AuditStatus == "1") {
            //审核通过
            SaveAllInfo(1);
        } else {
            //取消审核
            $.ajax({
                type: "post",
                url: "InformationAudit.ashx",
                data: {
                    "dataType": "AuditOrCancelAudit",
                    "AuditStatus": AuditStatus,
                    "TJBH": g_tjbh,
                    "TJCS": g_tjcs
                },
                dataType: "json",
                async: false,
                success: function (data) {
                    if (data['RetCode'] == "1") {
                        //成功提示，弹窗3秒后自动关闭,重新加载列表 
                        if (AuditStatus == "0") {
                            lc.layMsg("撤销审核成功");
                            g_auditStatus = "0";
                            $("#ShenHe").text("审核");
                            $("#ShenHe").attr("AuditStatus", "1");
                            SetButtonStyle_InputStatus();
                        } else {
                            lc.layMsg("审核成功");
                            g_auditStatus = "1";
                            $("#ShenHe").text("撤销审核");
                            $("#ShenHe").attr("AuditStatus", "0");
                            SetButtonStyle_InputStatus();
                        }
                    }
                    else {
                        showMsgModal(data['RetMsg'], "异常提示");
                    }
                },
                error: function (XMLHttpRequest, textStatus, errorThrown) {
                    showMsgModal("状态：" + textStatus + "<br/>出错提示：" + errorThrown, "撤销审核异常提示");
                }
            });
        }
    });

    //保存按钮 点击事件
    $(".BaseInfoSaveBtn").click(function () {
        saveuserbaseinfo(0);
    });

    //症状保存
    $(".ZZInfoSaveBtn").click(function () {
        savezzinfo();
    });

    //诊断证明书保存
    $(".ZDZMSInfoSaveBtn").click(function () {
        savezdzmsinfo();
    });

    //体检项目行单击
    $(document).on("click", ".tjDatalist li", function () {
        if (g_auditStatus == "0") {
            return false;
        }
        if (g_sumover == "1") {
            return false;
        }
        $(this).addClass("current").siblings('li').removeClass('current');
    });

    //体检项目行双击
    $(document).on("dblclick", ".tjDatalist li", function () {
        if (g_auditStatus == "0") {
            return false;
        }
        if (g_sumover == "1") {
            return false;
        }
        var BH = $(this).attr("data-id");
        var MC = $(this).html();
        var _html = '<li data-id="' + BH + '">' + MC + '</li>';
        var addFlag = true;
        $(".fcDatalist li").each(function () {
            var _BH = $(this).attr("data-id");
            var _MC = $(this).html();
            if (BH == _BH && MC == _MC) {
                addFlag = false;
            }
        });
        if (addFlag) {
            $(".fcDatalist").append(_html);
        }
        $(this).remove();
        g_fcUpdateFlag = "1";
    });

    //复查项目行单击
    $(document).on("click", ".fcDatalist li", function () {
        if (g_auditStatus == "0") {
            return false;
        }
        if (g_sumover == "1") {
            return false;
        }
        $(this).addClass("current").siblings('li').removeClass('current');
    });

    //复查项目行双击
    $(document).on("dblclick", ".fcDatalist li", function () {
        if (g_auditStatus == "0") {
            return false;
        }
        if (g_sumover == "1") {
            return false;
        }
        var BH = $(this).attr("data-id");
        var MC = $(this).html();
        var _html = '<li data-id="' + BH + '">' + MC + '</li>';
        var addFlag = true;
        $(".tjDatalist li").each(function () {
            var _BH = $(this).attr("data-id");
            var _MC = $(this).html();
            if (BH == _BH && MC == _MC) {
                addFlag = false;
            }
        });
        if (addFlag) {
            $(".tjDatalist").append(_html);
        }
        $(this).remove();
        g_fcUpdateFlag = "1";
    });

    //复查项目-添加
    $(".BoxContent_center .c1").click(function () {
        //未审核 不能操作
        if (g_auditStatus == "0") {
            return false;
        }
        //已评价不能操作 
        if (g_sumover == "1") {
            return false;
        }
        var BH = $(".tjDatalist li.current").attr("data-id");
        var MC = $(".tjDatalist li.current").html();
        if (BH == undefined && MC == undefined) {
            return false;
        }
        var _html = '<li data-id="' + BH + '">' + MC + '</li>';
        var addFlag = true;
        $(".fcDatalist li").each(function () {
            var _BH = $(this).attr("data-id");
            var _MC = $(this).html();
            if (BH == _BH && MC == _MC) {
                addFlag = false;
            }
        });
        if (addFlag) {
            $(".fcDatalist").append(_html);
        }
        $(".tjDatalist li.current").remove();

        g_fcUpdateFlag = "1";
    });

    //复查项目-删除
    $(".BoxContent_center .c2").click(function () {
        //未审核 不能操作
        if (g_auditStatus == "0") {
            return false;
        }
        //已评价不能操作 
        if (g_sumover == "1") {
            return false;
        }
        var BH = $(".fcDatalist li.current").attr("data-id");
        var MC = $(".fcDatalist li.current").html();
        if (BH == undefined && MC == undefined) {
            return false;
        }
        var _html = '<li data-id="' + BH + '">' + MC + '</li>';
        var UpdateFlag = true;
        $(".tjDatalist li").each(function () {
            var _BH = $(this).attr("data-id");
            var _MC = $(this).html();
            if (BH == _BH && MC == _MC) {
                UpdateFlag = false;
            }
        });
        if (UpdateFlag) {
            $(".tjDatalist").append(_html);
        }
        $(".fcDatalist li.current").remove();
        g_fcUpdateFlag = "1";
    });

    //保存复查信息
    $(".SaveFC").click(function () {
        savefcinfo();
    });

    // 综述输入框失去焦点
    $(document).on("blur", "#InspectionResults2", function () {
        if (g_auditStatus == "0") {
            return false;
        }
        if (g_sumover == "1") {
            return false;
        }
        var val = $("#InspectionResults2").val();
        val = val.replace(/\n/g, "<br/>");
        $("#InspectionResults1").html(val);

        $("#InspectionResults1").css("display", "block");
        $("#InspectionResults2").css("display", "none");
    });

    var editContext = "";
    //综述双击输入框显示
    $(document).on("dblclick", "#InspectionResults1", function () {
        if (g_auditStatus == "0") {
            return false;
        }
        if (g_sumover == "1") {
            return false;
        }
        var zsContext = $("#InspectionResults1").html();
        zsContext = zsContext.replace(/<br\s*\/?>/gi, "\r\n");
        zsContext = zsContext.replace(/&lt;/gi, "<");
        zsContext = zsContext.replace(/&gt;/gi, ">");
        $("#InspectionResults2").val(zsContext);
        $("#InspectionResults2").focus();
        $("#InspectionResults1").css("display", "none");
        $("#InspectionResults2").css("display", "block");

        //czs 2022/1/11 解决：双击多出一条滚动条 
        var fathheght = $("#jcjgResult").height();
        $("#InspectionResults2").css("height", (fathheght - 15) + "px")
    });



    // 诊断建议输入框失去焦点
    $(document).on("blur", "#zdjyResult .SuggestText", function () {
        var guid = $(this).attr("data-Guid");
        var str = $(this).val();

        if (g_sumover == "1") {
            return false;
        }

        $(this).hide();
        str = str.replace(/\n/g, "<br>");
        $(this).siblings("div").html(str).show();

        if (editContext.toUpperCase() == str.toUpperCase()) {

        }
        else {
            str = str.replace(new RegExp("<BR>", 'g'), "&");
            str = str.replace(new RegExp("<br>", 'g'), "&");

            var json = {
                Guid: guid,
                Suggest: str
            };

            $.ajax({
                type: "post",
                url: "InformationAudit.ashx",
                data: {
                    "dataType": "UpdateJYByGuid",
                    "JYInfoModel": JSON.stringify(json)
                },
                dataType: "json",
                async: false,
                success: function (data) {
                    if (data['RetCode'] == "1") {
                        lc.layMsg("修改成功");
                    }
                    else {
                        //异常提示
                        showMsgModal(data['RetMsg'], "修改诊断建议数据-异常提示");
                    }
                },
                error: function (XMLHttpRequest, textStatus, errorThrown) {
                    showMsgModal("状态：" + textStatus + "<br/>出错提示：" + errorThrown, "修改诊断建议数据-出错提示");
                }
            });
        }
    });

    //guojunjie at 20240808
    // 诊断建议输入框失去焦点
    $(document).on("blur", "#zdjyResult .SuggestName", function () {
        var guid = $(this).attr("data-Guid");
        var str = $(this).val();

        if (g_sumover == "1") {
            return false;
        }

        $(this).hide();
        str = str.replace(/\n/g, "<br>");
        $(this).siblings("div").html(str).show();

        if (editContext.toUpperCase() == str.toUpperCase()) {

        }
        else {
            str = str.replace(new RegExp("<BR>", 'g'), "&");
            str = str.replace(new RegExp("<br>", 'g'), "&");

            var json = {
                Guid: guid,
                Suggest: str
            };

            $.ajax({
                type: "post",
                url: "InformationAudit.ashx",
                data: {
                    "dataType": "UpdateZDMCByGuid",
                    "JYInfoModel": JSON.stringify(json)
                },
                dataType: "json",
                async: false,
                success: function (data) {
                    if (data['RetCode'] == "1") {
                        lc.layMsg("修改成功");
                    }
                    else {
                        //异常提示
                        showMsgModal(data['RetMsg'], "修改诊断建议数据-异常提示");
                    }
                },
                error: function (XMLHttpRequest, textStatus, errorThrown) {
                    showMsgModal("状态：" + textStatus + "<br/>出错提示：" + errorThrown, "修改诊断建议数据-出错提示");
                }
            });
        }
    });

    //诊断建议列表
    $(document).on("dblclick", "#ZDJYTableContent .textAreaBox", function () {
        var obj = $(this);
        if (g_sumover == "1") {
            return false;
        }
        var Context = obj.find("div").html();
        Context = Context.replace(/<br\s*\/?>/gi, "\r\n");
        Context = Context.replace(/&lt;/gi, "<");
        Context = Context.replace(/&gt;/gi, ">");
        $(this).find(".SuggestText").val(Context);
        $(".ZDJYTableContent .SuggestText").css("display", "none");
        $(this).find("div").css("display", "none");
        $(this).find(".SuggestText").css("display", "block");
        $(this).find(".SuggestText").focus();
    });

    //guojunjie at 20240808
    $(document).on("dblclick", "#ZDJYTableContent .textAreaBoxZD", function () {
        var obj = $(this);
        if (g_sumover == "1") {
            return false;
        }

        //guojunjie at 20240808 继续处理
        var Context =  obj[0].innerText
       // var Context = obj.find("div").innerText();
        Context = Context.replace(/<br\s*\/?>/gi, "\r\n");
        Context = Context.replace(/&lt;/gi, "<");
        Context = Context.replace(/&gt;/gi, ">");
        $(this).find(".SuggestName").val(Context);
        $(".ZDJYTableContent .SuggestName").css("display", "none");
        $(this).find("div").css("display", "none");
        $(this).find(".SuggestName").css("display", "block");
        $(this).find(".SuggestName").focus();
    });

    //提醒诊断 点击内容区域 查看列表
    $("#digRemind").on("dblclick", function () {
        if (g_auditStatus == "0") {
            return false;
        }
        //已评价不能操作 
        if (g_sumover == "1") {
            return false;
        }
        //加载所有的医生
        LoadAllJCYSList("");
        GetReminderDiagnosisList();
        $(".radioSelectBox .ulSelectBox").hide();
        lc.openModal("#remindDiagnos");
        $("#txtRemindMessage").val("")  //清空发送输入框
        //清空下拉选项勾选项和内容区
        $("#spAuditDoc").text("-不选择-")
        $(".radioSelectBox .ulSelectBox").find("li").find("a").find("img").each(function () {
            $(this).attr("src", "Image/radioFalseIcon.png")
        })
    })

    //提醒诊断 发送
    $("#Fason").click(function () {
        if (g_auditStatus == "0") {
            return false;
        }
        //已评价不能操作 
        if (g_sumover == "1") {
            return false;
        }
        var shortDate = getNowFormatDate();
        //消息内容
        var message = $("#txtRemindMessage").val();
        if (message == '') {
            lc.layMsg("发送信息不能为空");
            return false;
        }
        if (message.length > 200) {
            lc.layMsg('发送信息不能超过200个字符')
            return false;
        }
        //当前登录用户用户名
        var user = g_currUserName;
        var pNameText = $("#spAuditDoc").text();//已勾选人姓名
        var pIdText = $("#spAuditDoc").attr("data-id");//已勾选人ID
        var pNameArry = [];
        var pIdArry = [];
        if (pIdText != "" && pIdText != undefined) {
            if (pNameText != "" && pNameText != undefined) {
                pNameText = pNameText.substring(0, pNameText.length - 1);
                pNameArry = pNameText.split(",");
            }
            if (pIdText != "" && pIdText != undefined) {
                pIdText = pIdText.substring(0, pIdText.length - 1);
                pIdArry = pIdText.split(",");
            }
        }

        var ZDZMSJsonModel = {
            TJBH: g_tjbh,
            TJCS: g_tjcs,
            currDoc: g_currUserID,
            message: message,
            txDocId: pIdText,
            txDocName: pNameText
        };

        //请求后台方法
        $.ajax({
            type: "post",
            url: "InformationAudit.ashx",
            data: {
                "dataType": "AddTXZD",
                "AddTXZDInfo": JSON.stringify(ZDZMSJsonModel)
            },
            dataType: "json",
            async: false,
            success: function (data) {
                if (data['RetCode'] == "1") {
                    //拼接页面html
                    var _htmlMod = '';
                    var _htmlDiv = '';
                    if (pNameArry != null && pNameArry.length > 0) {
                        for (var i = 0; i < pNameArry.length; i++) {
                            _htmlMod += '<div>';
                            _htmlMod += '<p class=\"chatPeople\">' + user + '[' + shortDate + ']：</p>';
                            _htmlMod += '<p>' + message + '@' + pNameArry[i] + '</p>';
                            _htmlMod += '</div>';

                            _htmlDiv += '<div>';
                            _htmlDiv += '<p class=\"chatPeople\">' + user + '[' + shortDate + ']：</p>';
                            _htmlDiv += '<p class="linZColor">' + message + '@' + pNameArry[i] + '</p>';
                            _htmlDiv += '</div>';
                        }
                    } else {
                        _htmlMod += '<div>';
                        _htmlMod += '<p class=\"chatPeople\">' + user + '[' + shortDate + ']：</p>';
                        _htmlMod += '<p>' + message + '</p>';
                        _htmlMod += '</div>'
                            ;
                        _htmlDiv += '<div>';
                        _htmlDiv += '<p class=\"chatPeople\">' + user + '[' + shortDate + ']：</p>';
                        _htmlDiv += '<p class="linZColor">' + message + '</p>';
                        _htmlDiv += '</div>';
                    }
                    $("#RemindList").append(_htmlMod);
                    $("#digRemind").append(_htmlDiv);
                    $("#txtRemindMessage").val("");
                    $("#spAuditDoc").text("-不选择-");
                    $("#spAuditDoc").attr("data-id", "");
                    $("#TXDoctorDropdown .ulSelectBox li a img").removeClass("selRadioTrue").addClass("selRadioFalse");
                }
                else {
                    showMsgModal(data['RetMsg'], "发送提醒诊断-异常提示");
                }
            },
            error: function (XMLHttpRequest, textStatus, errorThrown) {
                showMsgModal("状态：" + textStatus + "<br/>出错提示：" + errorThrown, "发送提醒诊断-出错提示");
            }
        });
    })


    /**选择结论----------begin */
    //选择结论 左侧li点击
    $(".liBoxResult").find(".ulClickResultLeft").on("click", "li", function () {
        var obj = $(this);
        var type = obj.attr("data-id");//1职业禁忌症 2疑似职业病 3复查 4其他疾病或异常 5未见异常
        if (g_sumover == "1") {
            return false;
        }
        $("#xzjlBox .Search").attr("typeId", "");
        $("#xzjlBox .ulClickResultLeft li").removeClass("lihover");
        obj.addClass("lihover");
        $("#xzjlBox  .ulClickResultCenter").html("");
        $("#xzjlBox .Search").attr("typeId", "");
        $(".chooseUl2 .liBoxResult .Search").val("");
        if (type == "1" || type == "2") {
            $("#xzjlBox .Search").attr("typeId", type);
            var YHYSBHStr = $("#xzjlBox .Search").attr("yhys-id");
            var listResult = GetMBJBList(YHYSBHStr, type, '');
            var _html = GetMBJBHtml(type, listResult);
            $("#xzjlBox  .ulClickResultCenter").html(_html);

        } else {
            if (type == "3") {
                var _html = '<li data-id="3" data-TypeOfDisease="3" class=""><span>复查</span></li>';
                $("#xzjlBox  .ulClickResultCenter").html(_html);

                var IsHave = 0;
                $(".ulClickResultRight li").each(function () {
                    var dataId = $(this).attr("data-id");
                    var dataTypeOfDisease = $(this).attr("data-TypeOfDisease");
                    if (dataId == "3" && dataTypeOfDisease == "3") {
                        IsHave = 1;
                    }
                });
                if (IsHave == 1) {
                    $("#xzjlBox  .ulClickResultCenter").html("");
                }

            } else if (type == "4") {
                var _html = '<li data-id="4" data-TypeOfDisease="4" class=""><span>其它疾病或异常</span></li>';
                $("#xzjlBox  .ulClickResultCenter").html(_html);
                var IsHave = 0;
                $(".ulClickResultRight li").each(function () {
                    var dataId = $(this).attr("data-id");
                    var dataTypeOfDisease = $(this).attr("data-TypeOfDisease");
                    if (dataId == "4" && dataTypeOfDisease == "4") {
                        IsHave = 1;
                    }
                });
                if (IsHave == 1) {
                    $("#xzjlBox  .ulClickResultCenter").html("");
                }
            } else if (type == "5") {
                var _html = '<li data-id="5" data-TypeOfDisease="5" class=""><span>未见异常</span></li>';
                $("#xzjlBox  .ulClickResultCenter").html(_html);
                var IsHave = 0;
                $(".ulClickResultRight li").each(function () {
                    var dataId = $(this).attr("data-id");
                    var dataTypeOfDisease = $(this).attr("data-TypeOfDisease");
                    if (dataId == "5" && dataTypeOfDisease == "5") {
                        IsHave = 1;
                    }
                });
                if (IsHave == 1) {
                    $("#xzjlBox  .ulClickResultCenter").html("");
                }
            }
        }


        RightLiBindClickEvent();
    });
    CenterLiBindClickEvent();
    //点击选择结论
    $("#XZJL").click(function () {
        //未审核 不能操作
        if (g_auditStatus == "0") {
            return false;
        }
        //已评价不能操作 
        if (g_sumover == "1") {
            return false;
        }

        //czs 2021/10/28
        var checResHtml = $("#InspectionResults1").html();
        var checResTextareaVal = $("#InspectionResults2").val();


        GetZYJKDA_ZYPJModel(0);
        RightLiBindClickEvent();


        //czs 2021/10/28
        $("#InspectionResults1").html(checResHtml)
        checResHtml = checResHtml.replace(/<br\s*\/?>/gi, "\r\n");
        checResHtml = checResHtml.replace(/&lt;/gi, "<");
        checResHtml = checResHtml.replace(/&gt;/gi, ">");
        $("#InspectionResults2").val(checResTextareaVal)
        $("#InspectionResults3").val(checResTextareaVal)

        lc.openModal('#xzjlBox');
    });

    //生成目标疾病
    $("#MakeMBJB").click(function () {
        //未审核 不能操作
        if (g_auditStatus == "0") {
            return false;
        }
        //已评价不能操作 
        if (g_sumover == "1") {
            return false;
        }
        lc.openModal('#SureMakeMBJB');
    });

    //确定生成目标疾病弹窗 重新生成点击
    $(".SureMakeMBJB #Sure").click(function () {
        MakeUserMBJB();
    });

    //确定生成目标疾病弹窗 不生成点击
    $("#Cancel").click(function () {
        lc.closeModal('#SureMakeMBJB');
    });

    //选择结论弹窗 添加
    $("#xzjlBox .btnCent .Add").click(function () {
        if (g_sumover == "1") {
            return false;
        }
        var Arry = [];
        $(".ulClickResultCenter li.lihover").each(function () {
            var obj = $(this);
            var dataId = $(this).attr("data-id");
            var dataName = $(this).find("span").text();
            var dataTypeOfDisease = $(this).attr("data-TypeOfDisease");
            var json = { dataId: dataId, dataName: dataName, dataTypeOfDisease: dataTypeOfDisease };
            Arry.push(json);
        });
        if (Arry.length == 0) {
            return false;
        }

        //获取左侧选中的值
        var leftType = $(".ulClickResultLeft li.lihover").attr("data-id");//左侧选的类型 //1职业禁忌症 2疑似职业病 3复查 4其他疾病或异常 5未见异常
        if (leftType == "1" || leftType == "2") {

            //移除 “复查”、“其它疾病或异常”、“未见异常”
            $(".ulClickResultRight li").each(function () {
                var objR = $(this);
                var _TypeOfDisease = objR.attr("data-TypeOfDisease");
                if (_TypeOfDisease == "3" || _TypeOfDisease == "4" || _TypeOfDisease == "5") {
                    objR.remove();
                }
            });

            for (var i = 0; i < Arry.length; i++) {
                var dataId = Arry[i].dataId;
                var dataName = Arry[i].dataName;
                var dataTypeOfDisease = Arry[i].dataTypeOfDisease;
                var MBJBTypeName = "";
                if (dataTypeOfDisease == 1) {
                    MBJBTypeName = "职业禁忌证";
                } else {
                    MBJBTypeName = "疑似职业病";
                }
                var IsHaveFlag = 0;
                $(".ulClickResultRight li").each(function () {
                    var objRight = $(this);
                    var _dataId = objRight.attr("data-id");
                    var _dataName = objRight.find("span").text();
                    var _dataTypeOfDisease = objRight.attr("data-TypeOfDisease");
                    if (_dataId == dataId && _dataName == dataName && _dataTypeOfDisease == dataTypeOfDisease) {
                        IsHaveFlag = 1;
                    }
                });
                if (IsHaveFlag == 0) {
                    var _html = '<li data-id="' + dataId + '" data-TypeOfDisease="' + dataTypeOfDisease + '"  ><span>' + MBJBTypeName + '> ' + '</span><span class="MBJBName">' + dataName + '</span></li>';
                    $(".ulClickResultRight").append(_html);
                }

                $(".ulClickResultCenter li.lihover").each(function () {
                    var obj = $(this);
                    var dataId = $(this).attr("data-id");
                    var dataName = $(this).find("span").text();
                    var dataTypeOfDisease = $(this).attr("data-TypeOfDisease");
                    var objRight = $(this);
                    var _dataId = objRight.attr("data-id");
                    var _dataName = objRight.find("span").text();
                    var _dataTypeOfDisease = objRight.attr("data-TypeOfDisease");
                    if (_dataId == dataId && _dataName == dataName && _dataTypeOfDisease == dataTypeOfDisease) {
                        obj.remove();
                    }
                });
            }
        }
        else if (leftType == "3") {
            $(".ulClickResultRight").html("");
            $(".ulClickResultCenter").html("");
            var _html = '<li data-id="3" data-TypeOfDisease="3"><span class="MBJBName">复查</span></li>';
            $(".ulClickResultRight").append(_html);
        } else if (leftType == "4") {
            $(".ulClickResultRight").html("");
            $(".ulClickResultCenter").html("");
            var _html = '<li data-id="4" data-TypeOfDisease="4"><span class="MBJBName">其它疾病或异常</span></li>';
            $(".ulClickResultRight").append(_html);
        } else if (leftType == "5") {
            $(".ulClickResultRight").html("");
            $(".ulClickResultCenter").html("");
            var _html = '<li data-id="5" data-TypeOfDisease="5"><span class="MBJBName">未见异常</span></li>';
            $(".ulClickResultRight").append(_html);
        }



    });


    //删除***
    $("#xzjlBox .btnCent .Delete").click(function () {
        if (g_sumover == "1") {
            return false;
        }
        var type = $(".ulClickResultLeft li.lihover").attr("data-id");
        $(".ulClickResultRight li.lihover").each(function () {
            var obj = $(this);
            var typeFlag = 0;
            var dataId = $(this).attr("data-id");
            var dataName = $(this).find("span.MBJBName").text();
            var dataTypeOfDisease = $(this).attr("data-TypeOfDisease");
            if (dataTypeOfDisease == type) {
                typeFlag = 1;
            }
            var IsHaveFlag = 0;
            $(".ulClickResultCenter li").each(function () {
                var _dataId = $(this).attr("data-id");
                var _dataName = $(this).find("span").text();
                var _dataTypeOfDisease = $(this).attr("data-TypeOfDisease");
                if (_dataId == dataId && _dataName == dataName && _dataTypeOfDisease == dataTypeOfDisease) {
                    IsHaveFlag = 1;
                }
            });
            if (IsHaveFlag == 0) {
                var _html = '<li data-id="' + dataId + '" data-TypeOfDisease="' + dataTypeOfDisease + '" ><span>' + dataName + '</span></li>';
                obj.remove();
                if (typeFlag == 1) {
                    $(".ulClickResultCenter").append(_html);
                }
            } else {
                obj.remove();
            }
        });
    });

    //选择结论弹窗确定点击事件
    $("#SaveXZJLBtn").click(function () {
        if (g_sumover == "1") {
            return false;
        }
        var MBJBArry = [];
        var FC = "0";//复查
        var QTYC = "0";//其它疾病或异常
        var WJYC = "0";//未见异常
        $(".ulClickResultRight li").each(function () {
            var BH = $(this).attr("data-id");
            var MBJBName = $(this).find("span.MBJBName").text();
            var TypeOfDisease = $(this).attr("data-typeofdisease");
            if (TypeOfDisease == "1" | TypeOfDisease == "2") {
                if (BH != "" && BH != undefined && MBJBName != "" && MBJBName != undefined && TypeOfDisease != "" && TypeOfDisease != undefined) {
                    MBJBArry.push({ MBJBBH: BH, MBJBName: MBJBName, TypeOfDisease: TypeOfDisease });
                }
            } else {
                if (TypeOfDisease == "4") {
                    QTYC = "1";
                }
                if (TypeOfDisease == "3") {
                    FC = "1";
                }
                if (TypeOfDisease == "5") {
                    WJYC = "1";
                }
            }
        });

        var UserMBJBJsonModel = {
            TJBH: g_tjbh,
            TJCS: g_tjcs,
            UserMBJBList: MBJBArry,
            FC: FC,
            QTYC: QTYC,
            WJYC: WJYC
        };

        $.ajax({
            type: "post",
            url: "InformationAudit.ashx",
            data: {
                "dataType": "SaveUserMBJB",
                "UserMBJBModel": JSON.stringify(UserMBJBJsonModel)
            },
            dataType: "json",
            async: false,
            success: function (data) {
                if (data['RetCode'] == "1") {
                    var returnData = data;
                    if (returnData != null) {
                        var ZDJL = returnData.ZDJL;
                        var CLYJ = returnData.CLYJ;
                        $("#DiagnosisConclusion").val(ZDJL);
                        $("#HandlingOpinions").val(CLYJ);
                        $("#xzjlBox .ulClickResultLeft li").removeClass("lihover");

                        //【1892】202304 CJS 判断是否把结论设为复查
                        if (FC == "1") {
                            $("#tarNav_liReview").show();
                            lc.layMsg("请设置复查项目");
                        }
                        else {
                            $("#tarNav_liReview").hide();
                        }

                    }
                    lc.closeModal('#xzjlBox');
                }
                else {
                    showMsgModal(data['RetMsg'], "职业健康档案评价-保存目标疾病-提示");
                }
            },
            error: function (XMLHttpRequest, textStatus, errorThrown) {
                showMsgModal("状态：" + textStatus + "<br/>出错提示：" + errorThrown, "职业健康档案评价-保存目标疾病-出错提示");
            }
        });

    });

    /**选择结论----------end */


    //烟酒史 相关事件-------begin
    //吸烟频率
    $(".smokeTimeTitle").find("span").click(function () {
        if (g_auditStatus == "1") {
            //已审核
            return false;
        }
        if (g_sumover == "1") {
            return false;
        }
        var smokeRadioTrue = $(this).attr("data-text");
        //if (smokeRadioTrue == "不吸烟") {//hurm 20260106
        if (smokeRadioTrue == "从不吸") {
            $(".smokeTimeinput").each(function () {
                $(this).attr("disabled", true)
            })
            $("#XYSL").val("");
            $("#XYNL").val("");
            $("#XYYS").val(""); //20240627 hjt 
        } else {
            $(".smokeTimeinput").each(function () {
                $(this).attr("disabled", false)
            })
        }
    })
    //饮酒频率 
    $(".drinkTimeTitle").find("span").click(function () {
        if (g_auditStatus == "1") {
            //已审核
            return false;
        }
        if (g_sumover == "1") {
            return false;
        }
        var smokeRadioTrue = $(this).attr("data-text");
        if (smokeRadioTrue == "不饮酒") {
            $(".drinkTimeinput").each(function () {
                $(this).attr("disabled", true)
            })
            $("#YJSL").val("");
            $("#YJSJ").val("");
            $("#YJYF").val(""); //20240627 hjt 
        } else {
            $(".drinkTimeinput").each(function () {
                $(this).attr("disabled", false)
            })
        }
    })

    //烟酒史 相关事件-------end


    //症状 --生成描述
    $(".MakeDesc").click(function () {
        if (g_auditStatus == "1") {
            //已审核
            return false;
        }
        if (g_sumover == "1") {
            return false;
        }
        MakeZZDesc();
        g_zzUpateFlag = "1";
    });


    //点击 评价完成
    $("#SavePJ").click(function () {
        //未审核 不能操作
        if (g_auditStatus == "0") {
            return false;
        }
        //已评价不能操作 
        if (g_sumover == "1") {
            return false;
        }
        var WJXMTipInfo = "";//未检项目提示信息 为空表示没有未检项目
        //判断有没有未检项目
        $.ajax({
            type: "post",
            url: "InformationAudit.ashx",
            data: {
                "dataType": "GetPJWJXMInfo",
                "TJBH": g_tjbh,
                "TJCS": g_tjcs
            },
            dataType: "json",
            async: false,
            success: function (data) {
                if (data['RetCode'] == "1") {
                    var msg = data.RetMsg;
                    if (msg != "") {
                        WJXMTipInfo = msg;
                    }
                } else {
                    showMsgModal(data['RetMsg'], "评价时，获取未检项目信息-异常提示");
                }
            },
            error: function (XMLHttpRequest, textStatus, errorThrown) {
                showMsgModal("状态：" + textStatus + "<br/>出错提示：" + errorThrown, "评价时，获取未检项目信息-出错提示");
            }
        });

        if (WJXMTipInfo == "") {
            //执行评价
            submitpj("1");
        } else {
            //弹窗   弹窗名称“检查提醒”，内容为 WJXMTipInfo
            //确定 执行评价  取消 不执行评价
            lc.askPop({
                title: "检查提醒",//标题
                content: WJXMTipInfo, //弹窗内容
                btn: ['是', '否'], //默认值单个按钮确认
                success: function () {
                    lc.closeAskPop();
                    submitpj("1");
                }, //第一个按钮回调函数 默认关闭询问框
                fail: function () {
                    lc.closeAskPop();
                } //第二个按钮回调函数 默认关闭询问框
            })
        }

    });

    //取消评价
    $("#QXPJ").click(function () {
        //未审核 不能操作
        if (g_auditStatus == "0") {
            return false;
        }
        //未评价不能操作 
        if (g_sumover == "1") {
            $.ajax({
                type: "post",
                url: "InformationAudit.ashx",
                data: {
                    "dataType": "QXPJ",
                    "TJBH": g_tjbh,
                    "TJCS": g_tjcs,
                    "UserID": g_currUserID
                },
                dataType: "json",
                async: false,
                success: function (data) {
                    if (data['RetCode'] == "1") {
                        var returnData = data.RetData;
                        //取消评价成功
                        g_sumover = returnData;//0未检 1已评价 2在检 3待评价
                        if (g_sumover == "2") {
                            $("#sumoverImage").attr("src", "Image/statTop2.png");
                        } else if (g_sumover == "3") {
                            $("#sumoverImage").attr("src", "Image/statTop3.png");
                        }
                        var myDate = new Date();
                        var year = myDate.getFullYear();   //获取完整的年份(4位,1970-????)
                        var month = myDate.getMonth() + 1;      //获取当前月份(0-11,0代表1月)
                        var day = myDate.getDate();       //获取当前日(1-31) 
                        var startTime = year + "-" + (month) + "-" + day;
                        $("#PJSJ").val(startTime);
                        lc.layMsg("取消成功");

                        //设置按钮状态
                        SetButtonStyle_InputStatus();
                    } else {
                        showMsgModal(data['RetMsg'], "职业健康档案评价-取消评价-异常提示");
                    }
                },
                error: function (XMLHttpRequest, textStatus, errorThrown) {
                    showMsgModal("状态：" + textStatus + "<br/>出错提示：" + errorThrown, "取消评价-出错提示");
                }
            });
        }

    });

    //关闭弹窗 测试关闭窗体是否有数据修改
    //$("#Close").click(function () {
    //    var flag = $("#divHideClose").html();
    //    console.log("flag:" + flag);
    //});


    //hurm 20250813接害工龄的年月失去焦点事件
    // 当JHGL_N输入框失去焦点时触发
    $('#JHGL_N').on('blur', function () {
        if ($('#ZyS .daBox tr').length > 0) {
            return;
        }
        // 获取年份和月份
        var years = $.trim($(this).val());
        var months = $.trim($('#JHGL_Y').val());

        // 检查是否都有值
        if (years === '' || months === '') {
            return; // 如果年或月有一个没填，直接返回
        }

        // 转换为数字
        years = parseInt(years, 10) || 0;
        months = parseInt(months, 10) || 0;

        // 如果都是0，设置当前日期
        if (years === 0 && months === 0) {
            var today = new Date();
            var formattedDate = today.getFullYear() + '-' +
                ('0' + (today.getMonth() + 1)).slice(-2) + '-' +
                ('0' + today.getDate()).slice(-2);
            $('#JHRQ').val(formattedDate);
            return;
        }

        // 计算总月数
        var totalMonths = (years * 12) + months;

        // 获取当前日期
        var currentDate = new Date();
        var currentYear = currentDate.getFullYear();
        var currentMonth = currentDate.getMonth();
        var currentDay = currentDate.getDate();

        // 计算新日期
        var newYear = currentYear - Math.floor(totalMonths / 12);
        var newMonth = currentMonth - (totalMonths % 12);

        // 处理月份为负的情况
        if (newMonth < 0) {
            newYear -= 1;
            newMonth += 12;
        }

        // 创建新日期
        var newDate = new Date(newYear, newMonth, currentDay);

        // 格式化日期为 YYYY-MM-DD
        var formattedDate = newDate.getFullYear() + '-' +
            ('0' + (newDate.getMonth() + 1)).slice(-2) + '-' +
            ('0' + newDate.getDate()).slice(-2);

        // 这里可以将结果设置到需要的元素中
        $('#JHRQ').val(formattedDate);
    });

    // 同时为月份输入框也添加相同的事件处理
    $('#JHGL_Y').on('blur', function () {
        $('#JHGL_N').trigger('blur');
    });

})


// 计算接害日期 liteng 20250213
function calculateJHRQ() {
    // 获取接害工龄的年和月
    var years = parseInt(document.getElementById("JHGL_N").value) || 0;
    var months = parseInt(document.getElementById("JHGL_Y").value) || 0;

    // 获取当前日期
    var currentDate = new Date();

    // 计算接害日期
    var jhrq = new Date(
        currentDate.getFullYear() - years,
        currentDate.getMonth() - months,
        currentDate.getDate()
    );

    // 格式化日期为 YYYY-MM-DD
    var formattedDate = jhrq.getFullYear() + '-' +
        ('0' + (jhrq.getMonth() + 1)).slice(-2) + '-' +
        ('0' + jhrq.getDate()).slice(-2);

    // 将计算出的日期赋值给接害日期输入框
    document.getElementById("JHRQ").value = formattedDate;
}

// 绑定事件（兼容 IE7） liteng 20250213
function addEvent(element, eventName, handler) {
    if (element.attachEvent) {
        // IE7 使用 attachEvent
        element.attachEvent("on" + eventName, handler);
    } else {
        // 其他浏览器使用 addEventListener
        element.addEventListener(eventName, handler, false);
    }
}

//检查结果文本域 响应 同步值到div
function TextAreaKeyUp() {
    var val = $("#InspectionResults2").val();
    $("#InspectionResults1").html(val);
    $("#InspectionResults1").css("display", "none");
    $("#InspectionResults2").css("display", "block");
}

/**
 * 保存用户信息
 * @param {any} actionType 0保存用户基本信息 1操作审核通过
 */
function saveuserbaseinfo(actionType) {
    actionType = actionType == undefined ? "0" : actionType;
    actionType = actionType == "" ? "0" : actionType;

    if (actionType == "0") {
        //已审核
        if (g_auditStatus == "1") {
            return false;
        }
        //已评价不能操作 
        if (g_sumover == "1") {
            return false;
        }
    } else {
        //已评价不能操作 
        if (g_sumover == "1") {
            return false;
        }
    }

    if (g_tjbh == "" | g_tjcs == "") {
        lc.layMsg("请先选择人员");
        return false;
    }
    var BaseInfo = "";

    //基础信息
    var XM = $("#XM").val();//姓名
    var Age = $("#Age").val();//年龄
    var ZGL = "";//总工龄
    var ZGL_N = $("#ZGL_N").val();//总工龄-年
    var ZGL_Y = $("#ZGL_Y").val();//总工龄-月

    ZGL_N = ZGL_N == undefined ? "" : ZGL_N;
    ZGL_N = ZGL_N == null ? "" : ZGL_N;

    ZGL_Y = ZGL_Y == undefined ? "" : ZGL_Y;
    ZGL_Y = ZGL_Y == null ? "" : ZGL_Y;

    if (ZGL_N == "" && ZGL_Y == "") {
        if ($("#divHideClose").html() == "1") {
            lc.layMsgAlert("总工龄不能为空！");
        } else {
            lc.layMsg('总工龄不能为空!');
        }
        return "0";
    } else {
        var num = Number(ZGL_Y);
        if (num > 12) {
            if ($("#divHideClose").html() == "1") {
                lc.layMsgAlert("总工龄月份不能大于12月份！");
            } else {
                lc.layMsg('总工龄月份不能大于12月份!');
            }
            return "0";
        }
    }
    //czs 2021/10/26
    //校验接害工龄不能大于总工龄:  
    var ZGL_Y = Number($("#ZGL_N").val());
    var ZGL_M = Number($("#ZGL_Y").val());
    var JHGL_Y = Number($("#JHGL_N").val());
    var JHGL_M = Number($("#JHGL_Y").val());

    if (ZGL_Y == "") {
        ZGL_Y = 0;
    }
    if (ZGL_M == "") {
        ZGL_M = 0;
    }
    if (JHGL_Y == "") {
        JHGL_Y = 0;
    }
    if (JHGL_M == "") {
        JHGL_M = 0;
    }
    var allZGL = ZGL_Y * 12 + ZGL_M;
    var allJHGL = JHGL_Y * 12 + JHGL_M;
    if (allJHGL > allZGL) {
        //$("#JHGL_N").focus()
        //$(".conTenBox").scrollTop(0)
        lc.layMsg("接害工龄不能大于总工龄!");
        return;
    }

    ZGL = ZGL_Y + "," + ZGL_M;

    var CSNYR = $("#CSNYR").val();//出生年月日
    var XB = $("#XB").val();//性别
    var TBRQ = $("#TBRQ").val();//填表日期
    var JHRQ = $("#JHRQ").val();//开始接害日期 liteng 20250213
    var JHGL = "";//接害工龄
    var JHGL_N = $("#JHGL_N").val();//接害工龄-年
    var JHGL_Y = $("#JHGL_Y").val();//接害工龄-月
    JHGL_N = JHGL_N == undefined ? "" : JHGL_N;
    JHGL_N = JHGL_N == null ? "" : JHGL_N;
    JHGL_Y = JHGL_Y == undefined ? "" : JHGL_Y;
    JHGL_Y = JHGL_Y == null ? "" : JHGL_Y;    
    if (JHGL_N == "" && JHGL_Y == "") {
        if ($("#divHideClose").html() == "1") {
            lc.layMsgAlert("接害工龄不能为空！");
        } else {
            lc.layMsg('接害工龄不能为空!');
        }
        return "0";
    } else {
        var numY = Number(JHGL_Y);
        if (numY > 12) {
            if ($("#divHideClose").html() == "1") {
                lc.layMsgAlert("接害工龄月份不能大于12月份！");
            } else {
                lc.layMsg('接害工龄月份不能大于12月份!');
            }
            return "0";
        }
    }
    //没有填0 liteng 20250213
    if (JHGL_Y == "") {
        JHGL_Y = 0;
    }
    if (JHGL_N == "") {
        JHGL_N = 0;
    }
    JHGL = JHGL_N + "," + JHGL_Y;

    var DWMC = $("#DWMC").val();//单位名称（体检单位）
    var LXFS = $("#LXFS").val();//联系方式
    LXFS = LXFS == undefined ? "" : LXFS;
    LXFS = LXFS == null ? "" : LXFS;
    if (LXFS == "") {
        if ($("#divHideClose").html() == "1") {
            //$(".conTenBox").scrollTop(0)
            lc.layMsgAlert("手机号码不能为空！");
            //$("#LXFS").focus()
        } else {
            //$(".conTenBox").scrollTop(0)
            lc.layMsg('手机号码不能为空!');
            // $("#LXFS").focus()
        }
        return "0";
    } else if (LXFS != "") {
        var re = /^1[3456789]\d{9}$/;
        var tel = LXFS;
        tel = tel.replace(/\s+/g, '').replace(/-/g, '');
        if (!re.test(tel)) {
            if ($("#divHideClose").html() == "1") {
                lc.layMsgAlert("手机号码格式不正确！");
            } else {
                lc.layMsg('手机号码格式不正确!');
            }
            return "0";
        }
    }
    var GH = $("#GH").val();//工号
    var TJLBBH = $("#TJLBText").attr("data-id");//体检类别编号
    var CJBH = $("#CJText").attr("data-id");//车间编号
    if (CJBH == "0" | CJBH == "") {
        if ($("#divHideClose").html() == "1") {
            lc.layMsgAlert("请选择车间！");
        } else {
            lc.layMsg('请选择车间!');
        }
        return "0";
    }
    var GZBH = $("#GZText").attr("data-id");//工种编号
    if (GZBH == "0" | GZBH == "") {
        if ($("#divHideClose").html() == "1") {
            lc.layMsgAlert("请选择工种！");
        } else {
            lc.layMsg('请选择工种!');
        }
        return "0";
    }

    //有害因素
    var YHYSList = [];
    $("#YHYSBox .border1").each(function () {
        var YHYSBH = $(this).attr("YHYSBH");//有害因素编号
        var YHYSName = $(this).attr("YHYSName");//有害因素名称
        var UpdateFlag = $(this).attr("UpdateFlag");//是否可以删除标识（0不可以删除 1可以删除）
        if (YHYSBH != null && YHYSBH != undefined && YHYSBH != "" && YHYSName != null && YHYSName != undefined && YHYSName != "" && UpdateFlag != null && UpdateFlag != undefined && UpdateFlag != "") {
            YHYSList.push({ YHYSBH: YHYSBH, YHYSName: YHYSName, UpdateFlag: UpdateFlag });
        }
    });

    if (YHYSList.length == 0) {
        if (g_IsTJ == "0") {
            //个检
            if ($("#divHideClose").html() == "1") {
                lc.layMsgAlert("请先添加有害因素！");
            } else {
                lc.layMsg('请先添加有害因素!');
            }
            return "0";
        } else {
            //团检
            if ($("#divHideClose").html() == "1") {
                lc.layMsgAlert("请检查该人员所在单位分组是否存在有害因素！");
            } else {
                lc.layMsg('请检查该人员所在单位分组是否存在有害因素!');
            }
            return "0";
        }
    }

    //职业史
    var ZYSList = [];
    $("#ZyS .daBox tr").each(function () {
        var QSRQ = $(this).find("td").eq(0).text();//起始日期
        QSRQ == null ? "" : QSRQ;
        var ZZRQ = $(this).find("td").eq(1).text();//终止日期
        ZZRQ == null ? "" : ZZRQ;
        var GZDW = $(this).find("td").eq(2).text(); //工作单位
        GZDW == null ? "" : GZDW;
        var CJ = $(this).find("td").eq(3).text();//车间
        CJ == null ? "" : CJ;
        var GZ = $(this).find("td").eq(4).text();//工种
        GZ == null ? "" : GZ;
        var YHYSName = $(this).find("td").eq(5).text();//有害因素
        var YHYSBH = $(this).find("td").eq(5).attr("yhysBH");
        YHYSBH == null ? "" : YHYSBH;
        var FHCS = $(this).find("td").eq(6).text();//防护措施
        FHCS == null ? "" : FHCS;
        var GL = $(this).find("td").eq(7).text();//工龄
        GL == null ? "" : GL;
        var GL_N = GL.split('年')[0];
        GL_N = GL_N == undefined ? "0" : GL_N;
        var GL_Y = GL.split('年')[1].split('月')[0];
        GL_Y = GL_Y == undefined ? "0" : GL_Y;
        var GLText = GL_N + ',' + GL_Y;
        ZYSList.push({ ID: 0, QSRQ: QSRQ, ZZRQ: ZZRQ, GZDW: GZDW, CJ: CJ, GZ: GZ, YHYS: YHYSBH, FHCS: FHCS, GL: GLText });
    });
    //急慢性职业病史
    var JBMC = "";
    var _JBMC = $("#JBMCText").text();
    if (_JBMC != null && _JBMC != undefined && _JBMC != "") {
        JBMC = _JBMC;
    }
    var JBMCBH = "";
    var _JBMCBH = $("#JBMCText").attr("data-id");
    if (_JBMCBH != null && _JBMCBH != undefined && _JBMCBH != "") {
        JBMCBH = _JBMCBH;
    }

    //诊断日期
    var ZDRQ = $("#ZDRQ").val();

    //是否痊愈
    var SFQY = $(".SFQY span.lcRadioTrue").attr("data-value"); //-1表示为空 0表示否 1表示是
    SFQY = SFQY == undefined ? "" : SFQY;
    SFQY = SFQY == null ? "" : SFQY;
    SFQY = SFQY == "" ? "-1" : SFQY;

    //诊断单位
    var ZDDW = $("#ZDDW").val();
    //既往病史
    var JWS = $("#JWS").val();
    //其他病史
    var QT = $("#QT").val();

    //初潮年龄
    var CCNL = $("#CCNL").val();
    //经期天数
    var JQ = $("#JQ").val();
    //月经周期
    var ZQ = $("#ZQ").val();
    //停经年龄
    var TJNL = $("#TJNL").val();

    //现有子女
    var XYZN = $("#XYZN").val();
    //流产次数
    var LCCS = $("#LCCS").val();
    //早产次数
    var ZCCS = $("#ZCCS").val();
    //死产次数
    var SCCS = $("#SCCS").val();
    //异常胎次
    var YCTC = $("#YCTC").val();

    //烟酒史
    var SFXY = "";//是否吸烟
    var XYSL = "";//日吸烟数
    var XYNL = "";//烟龄
    var XYYS = "";//烟龄（月份） 20240627 hjt 
    SFXY = $(".JJS .smokeTimeTitle").find("span.lcRadioTrue").attr("data-value");
    SFXY = SFXY == null ? "" : SFXY;
    SFXY = SFXY == undefined ? "" : SFXY;
    if (SFXY != "") {
        XYSL = $("#XYSL").val();
        XYNL = $("#XYNL").val();
        XYYS = $("#XYYS").val(); // 20240627 hjt 
    }

    var SFYJ = "";//是否饮酒
    var YJSL = "";//日饮酒量
    var YJSJ = "";//酒龄
    var YJYF = "";//酒龄（月份） 20240627 hjt 
    SFYJ = $(".JJS .drinkTimeTitle").find("span.lcRadioTrue").attr("data-value");
    SFYJ = SFYJ == null ? "" : SFYJ;
    SFYJ = SFYJ == undefined ? "" : SFYJ;
    if (SFYJ != "") {
        YJSL = $("#YJSL").val();
        YJSJ = $("#YJSJ").val();
        YJYF = $("#YJYF").val(); //20240627 hjt 
    }
    //20240627 hjt 
    BaseInfo = {
        TJBH: g_tjbh, TJCS: g_tjcs,
        XM: XM, Age: Age, ZGL: ZGL, CSNYR: CSNYR,
        XB: XB, TBRQ: TBRQ, JSGL: JHGL, GZBH: GZBH,
        DWMC: DWMC, LXFS: LXFS, GH: GH, TJLBBH: TJLBBH, CJBH: CJBH,
        YHYSList: YHYSList, ZYSList: ZYSList,
        JBMC: JBMC, JBMCBH: JBMCBH, ZDRQ: ZDRQ, SFQY: SFQY, ZDDW: ZDDW, JWS: JWS, QT: QT,
        CCNL: CCNL, JQ: JQ, ZQ: ZQ, TJNL: TJNL,
        XYZN: XYZN, LCCS: LCCS, ZCCS: ZCCS, SCCS: SCCS, YCTC: YCTC,
        SFXY: SFXY, XYSL: XYSL, XYNL: XYNL, XYYS: XYYS, SFYJ: SFYJ, YJSL: YJSL, YJSJ: YJSJ, YJYF: YJYF,  
        ActionType: actionType, JHRQ: JHRQ//开始接害日期 liteng 20250213
    };

    $.ajax({
        type: "post",
        url: "InformationAudit.ashx",
        data: {
            "dataType": "SaveZYJKDAPJUserInfo",
            "BaseInfo": JSON.stringify(BaseInfo)
        },
        dataType: "json",
        async: false,
        success: function (data) {
            if (data['RetCode'] == "1") {
                if (actionType == "0") {
                    lc.layMsg("保存成功！");
                    BindBaseInfo("0");
                } else {
                    lc.layMsg("审核成功！");
                    g_auditStatus = "1";
                    $("#ShenHe").text("撤销审核");
                    $("#ShenHe").attr("AuditStatus", "0");
                    BindBaseInfo("0");
                }
                SetButtonStyle_InputStatus();

                //初始化 急慢性职业病-为无的情况
                if ($("#JBMCText") == "无" || $("#JBMCText").attr("data-id") == "0") {
                    BS_SetGray()
                } else {
                    BS_ClearGray()
                }

                return "1";
            }
            else {
                showMsgModal(data['RetMsg'], "职业健康档案评价-保存基本信息-异常提示");
                return "1";
            }
        },
        error: function (XMLHttpRequest, textStatus, errorThrown) {
            showMsgModal("状态：" + textStatus + "<br/>出错提示：" + errorThrown, "职业健康档案评价-保存基本信息-出错提示");
            return "0";
        }
    });
}



/**
 * 保存用户信息(基本信息、 症状信息)
 * @param {any} actionType 操作类型（0全部保存按钮 1审核按钮）
 */
function SaveAllInfo(actionType) {
    if (g_auditStatus == "1") {
        //已审核，不能操作保存
        return false;
    }
    if (g_sumover == "1") {
        return false;
    }

    var AuditStatus = "0";
    if (actionType == "1") {
        AuditStatus = "1";
    }

    var userInfoModel = "";
    var BaseInfo = "";
    var ZZInfo = "";

    //基础信息
    var XM = $("#XM").val();//姓名
    var Age = $("#Age").val();//年龄
    var ZGL = "";//总工龄
    var ZGL_N = $("#ZGL_N").val();//总工龄-年
    var ZGL_Y = $("#ZGL_Y").val();//总工龄-月
    ZGL_N = ZGL_N == undefined ? "" : ZGL_N;
    ZGL_N = ZGL_N == null ? "" : ZGL_N;
    ZGL_Y = ZGL_Y == undefined ? "" : ZGL_Y;
    ZGL_Y = ZGL_Y == null ? "" : ZGL_Y;
    if (ZGL_N == "" && ZGL_Y == "") {
        lc.layMsg("总工龄不能为空！");
        return false;
    } else {
        var num = Number(ZGL_Y);
        if (num > 12) {
            lc.layMsg("总工龄月份不能大于12月份！");
            $("#ZGL_Y").val("12");
            return false;
        }
    }
    //没有填0 liteng 20250213
    if (ZGL_N == "") {
        ZGL_N = 0;
    }
    if (ZGL_Y == "") {
        ZGL_Y = 0;
    }
    ZGL = ZGL_N + "," + ZGL_Y;


    var CSNYR = $("#CSNYR").val();//出生年月日
    var XB = $("#XB").val();//性别
    var TBRQ = $("#TBRQ").val();//填表日期
    var JHRQ = $("#JHRQ").val();//开始接害日期 liteng 20250213
    var JHGL = "";//接害工龄
    var JHGL_N = $("#JHGL_N").val();//接害工龄-年
    var JHGL_Y = $("#JHGL_Y").val();//接害工龄-月
    JHGL_N = JHGL_N == undefined ? "" : JHGL_N;
    JHGL_N = JHGL_N == null ? "" : JHGL_N;
    JHGL_Y = JHGL_Y == undefined ? "" : JHGL_Y;
    JHGL_Y = JHGL_Y == null ? "" : JHGL_Y;
    if (JHGL_N == "" && JHGL_Y == "") {
        lc.layMsg("接害工龄不能为空！");
        return;
    } else {
        var numY = Number(JHGL_Y);
        if (numY > 12) {
            lc.layMsg("接害工龄月份不能大于12月份！");
            return;
        }
    }
    //没有填0 liteng 20250213
    if (JHGL_Y == "") {
        JHGL_Y = 0;
    }
    if (JHGL_N == "") {
        JHGL_N = 0;
    }
    JHGL = JHGL_N + "," + JHGL_Y;


    var DWMC = $("#DWMC").val();//单位名称（体检单位）
    var LXFS = $("#LXFS").val();//联系方式 
    LXFS = LXFS == undefined ? "" : LXFS;
    LXFS = LXFS == null ? "" : LXFS;
    if (LXFS == "") {
        lc.layMsg("手机号码不能为空！");
        return;
    } else if (LXFS != "") {
        var re = /^1[3456789]\d{9}$/;
        var tel = LXFS;
        tel = tel.replace(/\s+/g, '').replace(/-/g, '');
        if (!re.test(tel)) {
            lc.layMsg('手机号码格式不正确!');
            return;
        }
    }
    var GH = $("#GH").val();//工号
    var TJLBBH = $("#TJLBText").attr("data-id");//体检类别编号
    var CJBH = $("#CJText").attr("data-id");//车间编号
    if (CJBH == "0" | CJBH == "") {
        lc.layMsg("请选择车间！");
        return;
    }
    var GZBH = $("#GZText").attr("data-id");//工种编号
    if (GZBH == "0" | GZBH == "") {
        lc.layMsg("请选择工种！");
        return;
    }

    //有害因素
    var YHYSList = [];
    $("#YHYSBox .border1").each(function () {
        var YHYSBH = $(this).attr("YHYSBH");//有害因素编号
        var YHYSName = $(this).attr("YHYSName");//有害因素名称
        var UpdateFlag = $(this).attr("UpdateFlag");//是否可以删除标识（0不可以删除 1可以删除）
        if (YHYSBH != null && YHYSBH != undefined && YHYSBH != "" && YHYSName != null && YHYSName != undefined && YHYSName != "" && UpdateFlag != null && UpdateFlag != undefined && UpdateFlag != "") {
            YHYSList.push({ YHYSBH: YHYSBH, YHYSName: YHYSName, UpdateFlag: UpdateFlag });
        }
    });
    if (YHYSList.length == 0) {
        lc.layMsg("请先添加有害因素");
        return false;
    }

    //职业史
    var ZYSList = [];
    $("#ZyS .daBox tr").each(function () {
        var QSRQ = $(this).find("td").eq(0).text();//起始日期
        QSRQ == null ? "" : QSRQ;
        var ZZRQ = $(this).find("td").eq(1).text();//终止日期
        ZZRQ == null ? "" : ZZRQ;
        var GZDW = $(this).find("td").eq(2).text(); //工作单位
        GZDW == null ? "" : GZDW;
        var CJ = $(this).find("td").eq(3).text();//车间
        CJ == null ? "" : CJ;
        var GZ = $(this).find("td").eq(4).text();//工种
        GZ == null ? "" : GZ;
        var YHYSName = $(this).find("td").eq(5).text();//有害因素
        var YHYSBH = $(this).find("td").eq(5).attr("yhysBH");
        YHYSBH == null ? "" : YHYSBH;
        var FHCS = $(this).find("td").eq(6).text();//防护措施
        FHCS == null ? "" : FHCS;
        var GL = $(this).find("td").eq(7).text();//工龄
        GL == null ? "" : GL;
        var GL_N = GL.split('年')[0];
        GL_N = GL_N == undefined ? "0" : GL_N;
        var GL_Y = GL.split('年')[1].split('月')[0];
        GL_Y = GL_Y == undefined ? "0" : GL_Y;
        var GLText = GL_N + ',' + GL_Y;
        ZYSList.push({ ID: 0, QSRQ: QSRQ, ZZRQ: ZZRQ, GZDW: GZDW, CJ: CJ, GZ: GZ, YHYS: YHYSBH, FHCS: FHCS, GL: GLText });
    });

    //急慢性职业病史
    var JBMC = "";
    var _JBMC = $("#JBMCText").text();
    if (_JBMC != null && _JBMC != undefined && _JBMC != "") {
        JBMC = _JBMC;
    }
    var JBMCBH = "";
    var _JBMCBH = $("#JBMCText").attr("data-id");
    if (_JBMCBH != null && _JBMCBH != undefined && _JBMCBH != "") {
        JBMCBH = _JBMCBH;
    }

    //诊断日期
    var ZDRQ = $("#ZDRQ").val();
    //是否痊愈
    var SFQY = $(".SFQY span.lcRadioTrue").attr("data-value"); //-1表示为空 0表示否 1表示是
    SFQY = SFQY == undefined ? "" : SFQY;
    SFQY = SFQY == null ? "" : SFQY;
    SFQY = SFQY == "" ? "-1" : SFQY;
    //诊断单位
    var ZDDW = $("#ZDDW").val();
    //既往病史
    var JWS = $("#JWS").val();
    //其他病史
    var QT = $("#QT").val();

    //初潮年龄
    var CCNL = $("#CCNL").val();
    //经期天数
    var JQ = $("#JQ").val();
    //月经周期
    var ZQ = $("#ZQ").val();
    //停经年龄
    var TJNL = $("#TJNL").val();

    //现有子女
    var XYZN = $("#XYZN").val();
    //流产次数
    var LCCS = $("#LCCS").val();
    //早产次数
    var ZCCS = $("#ZCCS").val();
    //死产次数
    var SCCS = $("#SCCS").val();
    //异常胎次
    var YCTC = $("#YCTC").val();


    //烟酒史
    var SFXY = "";//是否吸烟
    var XYSL = "";//日吸烟数
    var XYNL = "";//烟龄
    var XYYS = "";//烟龄（月份）20240627 hjt
    SFXY = $(".JJS .smokeTimeTitle").find("span.lcRadioTrue").attr("data-value");
    SFXY = SFXY == undefined ? "" : SFXY;
    SFXY = SFXY == null ? "" : SFXY;
    if (SFXY != "") {
        XYSL = $("#XYSL").val();
        XYNL = $("#XYNL").val();
        XYYS = $("#XYYS").val(); //20240627 hjt
    }

    var SFYJ = "";//是否饮酒
    var YJSL = "";//日饮酒量
    var YJSJ = "";//酒龄
    var YJYF = "";//酒龄（月份） 20240627 hjt
    SFYJ = $(".JJS .drinkTimeTitle").find("span.lcRadioTrue").attr("data-value");
    SFYJ = SFYJ == undefined ? "" : SFYJ;
    SFYJ = SFYJ == null ? "" : SFYJ;
    if (SFYJ != "") {
        YJSL = $("#YJSL").val();
        YJSJ = $("#YJSJ").val();
        YJYF = $("#YJYF").val(); //20240627 hjt
    }

    //症状
    var ZZArry = [];
    $("#tableContentZZ tr").each(function () {
        //找到所有的td  0 1 2 3 一组  根据4个一组来排
        var TdDom = $(this).find("td");
        //第一组
        var SymptomsID1 = TdDom.eq(0).text();//SymptomsID 症状ID
        var SymptomsName1 = TdDom.eq(1).text();//项目名称
        var SeverityOfSymptoms1 = TdDom.eq(2).find(".degree").html();//程度 
        SeverityOfSymptoms1 = SeverityOfSymptoms1 == undefined ? "-" : SeverityOfSymptoms1;
        var AppearDate1 = TdDom.eq(3).find(".AppearDate").val();//出现时间
        if (SymptomsID1 != "0" && SymptomsID1 != "") {
            var json1 = {
                ID: 0,
                TJBH: 0,
                TJCS: 0,
                SymptomsID: SymptomsID1,
                SeverityOfSymptoms: SeverityOfSymptoms1,
                SymptomsName: SymptomsName1,
                AppearDate: AppearDate1,
                CheckDate: '',
                CheckDoctor: '',
                LightShow: false
            };
            ZZArry.push(json1);
        }


        //第二组
        var SymptomsID2 = TdDom.eq(4).text();//SymptomsID 症状ID
        var SymptomsName2 = TdDom.eq(5).text();//项目名称
        var SeverityOfSymptoms2 = TdDom.eq(6).find(".degree").html();//程度 
        SeverityOfSymptoms2 = SeverityOfSymptoms2 == undefined ? "-" : SeverityOfSymptoms2;
        var AppearDate2 = TdDom.eq(7).find(".AppearDate").val();//出现时间
        if (SymptomsID2 != "0" && SymptomsID2 != "") {
            var json2 = {
                ID: 0,
                TJBH: 0,
                TJCS: 0,
                SymptomsID: SymptomsID2,
                SeverityOfSymptoms: SeverityOfSymptoms2,
                SymptomsName: SymptomsName2,
                AppearDate: AppearDate2,
                CheckDate: '',
                CheckDoctor: '',
                LightShow: false
            };
            ZZArry.push(json2);
        }


        //第三组
        var SymptomsID3 = TdDom.eq(8).text();//SymptomsID 症状ID
        var SymptomsName3 = TdDom.eq(9).text();//项目名称
        var SeverityOfSymptoms3 = TdDom.eq(10).find(".degree").html();//程度
        SeverityOfSymptoms3 = SeverityOfSymptoms3 == undefined ? "-" : SeverityOfSymptoms3;
        var AppearDate3 = TdDom.eq(11).find(".AppearDate").val();//出现时间
        if (SymptomsID3 != "0" && SymptomsID3 != "") {
            var json3 = {
                ID: 0,
                TJBH: 0,
                TJCS: 0,
                SymptomsID: SymptomsID3,
                SeverityOfSymptoms: SeverityOfSymptoms3,
                SymptomsName: SymptomsName3,
                AppearDate: AppearDate3,
                CheckDate: '',
                CheckDoctor: '',
                LightShow: false
            };
            ZZArry.push(json3);
        }

    });
    //症状描述
    var ZZDesc = $("#ZZDesc").val();
    if (ZZDesc == "") {
        //如果症状为空，根据用户症状程度来生成
        MakeZZDesc();
        ZZDesc = $("#ZZDesc").val();
    }

    //检查医生
    var JCYSID = $("#JCYSText").attr("data-id");
    if (JCYSID == "") {
        if (g_currUserType == "2") {
            lc.layMsg('检查医生不能为空!');
            return;
        }
    }
    JCYSID = JCYSID == "" ? g_currUserID : JCYSID;
    var JCYSName = $("#JCYSText").text();

    //检查日期
    var JCRQ = $("#JCRQ").val();
    BaseInfo = {
        TJBH: g_tjbh, TJCS: g_tjcs,
        XM: XM, Age: Age, ZGL: ZGL, CSNYR: CSNYR,
        XB: XB, TBRQ: TBRQ, JSGL: JHGL, GZBH: GZBH,
        DWMC: DWMC, LXFS: LXFS, GH: GH, TJLBBH: TJLBBH, CJBH: CJBH,
        YHYSList: YHYSList, ZYSList: ZYSList,
        JBMC: JBMC, JBMCBH: JBMCBH, ZDRQ: ZDRQ, SFQY: SFQY, ZDDW: ZDDW, JWS: JWS, QT: QT,
        CCNL: CCNL, JQ: JQ, ZQ: ZQ, TJNL: TJNL,
        XYZN: XYZN, LCCS: LCCS, ZCCS: ZCCS, SCCS: SCCS, YCTC: YCTC,
        SFXY: SFXY, XYSL: XYSL, XYNL: XYNL, XYYS: XYYS, SFYJ: SFYJ, YJSL: YJSL, YJSJ: YJSJ, YJYF: YJYF, JHRQ: JHRQ
    };

    ZZInfo = {
        ZZList: ZZArry,
        ZZDesc: ZZDesc,
        JCYSID: JCYSID,
        JCYSName: JCYSName,
        JCRQ: JCRQ,
        TJBH: g_tjbh,
        TJCS: g_tjcs
    };

    userInfoModel = {
        BaseInfo: BaseInfo,
        ZZInfo: ZZInfo,
        AuditStatus: AuditStatus,
        ActionType: actionType,
        //【1891】202303 CJS 入参增加档案信息读取时间
        TimeOfGetInfo: TimeOfGetInfo
    };
    userInfoModel = JSON.stringify(userInfoModel);

    $.ajax({
        type: "post",
        url: "InformationAudit.ashx",
        data: {
            "dataType": "SaveZYJKDASHUserInfo",
            "userInfoModel": userInfoModel
        },
        dataType: "json",
        async: false,
        success: function (data) {
            if (data['RetCode'] == "1") {
                if (actionType == "0") {
                    lc.layMsg("保存成功！");
                    BindBaseInfo("0");
                } else {
                    lc.layMsg("审核成功！");
                    g_auditStatus = "1";
                    BindBaseInfo("0");
                    LoadZZData();
                }
            }
            else {
                showMsgModal(data['RetMsg'], "职业健康档案审核-保存异常提示");
            }
        },
        error: function (XMLHttpRequest, textStatus, errorThrown) {
            showMsgModal("状态：" + textStatus + "<br/>出错提示：" + errorThrown, "职业健康档案审核-保存异常提示");
        }
    });
}

/**生成症状描述内容（症状描述内容为空时 根据规则生成） */
function MakeZZDesc() {
    //“体检者自XXXX年XX月XX日起存在偶有/较轻/明显/严重的XX症状” 
    var zzDesc = '体检者';//症状描述内容
    var ExsitCount = 0;
    $("#tableContentZZ tr").each(function () {
        var TdDom = $(this).find("td");
        //第一组
        var ZZDegree1 = TdDom.eq(2).find(".degree").html();//程度
        var XMName1 = TdDom.eq(1).text();//项目名称
        var AppearDate1 = TdDom.eq(3).find(".AppearDate").val();//出现时间
        var zzDesc1 = MakeDescText(ZZDegree1, XMName1, AppearDate1);
        if (zzDesc1 != "") { ExsitCount++; zzDesc += zzDesc1 }

        //第二组
        var ZZDegree2 = TdDom.eq(6).find(".degree").html();//程度
        var XMName2 = TdDom.eq(5).text();//项目名称
        var AppearDate2 = TdDom.eq(7).find(".AppearDate").val();//出现时间
        var zzDesc2 = MakeDescText(ZZDegree2, XMName2, AppearDate2);
        if (zzDesc2 != "") { ExsitCount++; zzDesc += zzDesc2 }

        //第三组
        var ZZDegree3 = TdDom.eq(10).find(".degree").html();//程度
        var XMName3 = TdDom.eq(9).text();//项目名称
        var AppearDate3 = TdDom.eq(11).find(".AppearDate").val();//出现时间
        var zzDesc3 = MakeDescText(ZZDegree3, XMName3, AppearDate3);
        if (zzDesc3 != "") { ExsitCount++; zzDesc += zzDesc3 }
    });
    $("#ZZDesc").val("");//先清空之前的值
    if (ExsitCount > 0) {
        $("#ZZDesc").val(zzDesc);
    }
    g_zzUpateFlag = "1";
}

//判断顶部按钮是否置灰，父类div添加class
function ZHJBXX_top(inputID) {
    if ($(inputID).prop("disabled") == true) {
        $(inputID).parent().addClass("f0f0")
    } else {
        $(inputID).parent().removeClass("f0f0")
    }
}

var reg = /^[A-Za-z0-9\u4e00-\u9fa5]+$/;

/**职业史车间检索 */
function SearchZYSCJ(searchEvent) {
    var search = $(searchEvent).val();
    if (search.length > 0 && !reg.test(search)) {
        lc.layMsg("只能输入汉字、字母和数字！");
        return false;
    }
    GetZYSCJList(search);
}

/**职业史工种检索 */
function SearchZYSGZ(searchEvent) {
    var search = $(searchEvent).val();
    if (search.length > 0 && !reg.test(search)) {
        lc.layMsg("只能输入汉字、字母和数字！");
        return false;
    }
    GetZYSGZList(search);
}

/**职业史有害因素检索 */
function SearchZYSYHYS(searchEvent) {
    var search = $(searchEvent).val();
    if (search.length > 0 && !reg.test(search)) {
        lc.layMsg("只能输入汉字、字母和数字！");
        return false;
    }
    GetZYSYHYSList(search);
}

/**职业史有害因素检索 */
function SearchZYSFHCS(searchEvent) {
    var search = $(searchEvent).val();
    if (search.length > 0 && !reg.test(search)) {
        lc.layMsg("只能输入汉字、字母和数字！");
        return false;
    }
    GetZYSFHCSList(search);
}

var regId = /^[0-9a-zA-Z]+$/;
var oldfilter = "";
//搜索框回车事件
function SearchBoxKeyDown() {
    oldfilter = $("#inputValue").val();//体检编号 流水号 索引卡号
    if (window.event.keyCode == "13") {
        if (g_tjbh == "" && g_tjcs == "") {
            CheckIsNeedUpdate_ZDJY_ZS(oldfilter);
        } else {
            var flag0 = CheckBaseInfoPageIsUpdate();//基本信息页 
            var flag1 = CheckZZPageIsUpdate();//症状页
            var flag2 = CheckZYPJPageIsUpdate();//职业评价 
            var flag3 = CheckFCPageIsUpdate();//复查 
            var flag4 = CheckZDZMSPageIsUpdate(); //诊断证明书
            if (flag0 == "0" && flag1 == "0" && flag2 == "0" && flag3 == "0" && flag4 == "0") {
                CheckIsNeedUpdate_ZDJY_ZS(oldfilter);
                return false;
            }
            //绑定当前需要操作保存信息的用户信息的体检编号和体检次数
            $("#surBtnOut").attr("g_update_tjbh", g_tjbh);
            $("#surBtnOut").attr("g_update_tjcs", g_tjcs);
            $("#cancelOut").attr("g_update_tjbh", g_tjbh);
            $("#cancelOut").attr("g_update_tjcs", g_tjcs);

            //绑定切换后读取的用户信息的体检编号和体检次数
            $("#surBtnOut").attr("g_tjbh", oldfilter);
            $("#cancelOut").attr("g_tjbh", oldfilter);

            var saveType = "0";//保存数据类型（0基本信息、1症状、2职业评价、3复查、4诊断证明书）
            var msg = "";
            var flag = "0";//0表示没有信息修改  1表示有信息修改
            if (flag0 == "1") {
                flag = "1";
                msg = "当前人员“基本信息”有数据未保存，是否保存?";
                saveType = "0";
            } else if (flag1 == "1") {
                flag = "1";
                msg = "当前人员“症状”有数据未保存，是否保存?";
                saveType = "1";
            }
            else if (flag2 == "1") {
                flag = "1";
                msg = "当前人员“职业评价”有数据未保存，是否保存?";
                saveType = "2";
            }
            else if (flag3 == "1") {
                flag = "1";
                msg = "当前人员“复查”有数据未保存，是否保存?";
                saveType = "3";
            }
            else if (flag4 == "1") {
                flag = "1";
                msg = "当前人员“诊断证明书”有数据未保存，是否保存?";
                saveType = "4";
            }
            //绑定当前操作是切换人 
            if (flag == "1") {
                $("#OutModal .remoText").text(msg);
                $("#surBtnOut").attr("saveType", saveType);
                $("#surBtnOut").attr("changeone", "1");

                $("#cancelOut").attr("saveType", saveType);
                $("#cancelOut").attr("changeone", "1");

                lc.openModal("#OutModal");
            }
        }

    }
}
function SearchBoxKeyUp() {
    var newfilter = $("#inputValue").val();
    if (newfilter.length > 0 && !regId.test(newfilter)) {
        $("#inputValue").val(oldfilter);
    }
}


/**
 * 判断是否需要更新诊断建议和综述
 * 返回值：json
 * RetCode[状态码：0提示信息]；RetMsg[提示信息]；RetData[返回的数据源]
RetCode：0 直接提示信息RetMsg；
         1询问是否重新生成；
         2多条体检记录，弹窗显示列表，列表数据RetData，List数据源；
         3没有数据，重新生成；
         4已经总检，使用综述字段
         500 异常
 * @param {any} searchStr 登记流水号、体检编号、索引卡号(DJLHS、TJBH、SYKH)
 */
function CheckIsNeedUpdate_ZDJY_ZS(searchStr) {
    //体检编号 流水号 索引卡号
    $.ajax({
        type: "post",
        url: "InformationAudit.ashx",
        data: {
            "dataType": "CheckIsNeedUpdate_ZDJY_ZS",
            "searchStr": searchStr
        },
        dataType: "json",
        async: false,
        success: function (data) {
            if (data['RetCode'] == "0") {
                showMsgModal(data['RetMsg'], "提示信息");
                $(".indexModalBox").addClass("hide");
            }
            else if (data['RetCode'] == "1") {
                g_tjbh = data.TJBH; //体检编号 
                g_tjcs = data.TJCS; //体检次数      

                ResetBasePage();
                ResetZZPage();
                ResetPJPage();
                ResetFCPage();
                ResetZDZMSPage();

                MakeNewZDJY(); //先重新生成综述建议 
                BindBaseInfo(""); //用户基本信息    

                LoadZZData();//症状相关 
                GetZYJKDA_ZYPJModel(1);//职业评价
                GetReminderDiagnosisList();//提醒诊断(弹窗中的数据、左下角列表的数据)
                GetDiagnosisSuggestNewList();//诊断建议列表  
                GetFCTJXMList("");//获取复查项目列表
                GetUserFCInfoModel();//获取当前用户复查信息 
                GetZDZMS();
                ChangeTap("0");

                $(".indexModalBox").addClass("hide");
                lc.askPop({
                    title: "提示",//标题
                    content: "该人的检查结果曾经生成过，本次是否删除原来的检查结果！", //弹窗内容
                    btn: ['是', '否'], //默认值单个按钮确认
                    success: function () {
                        lc.closeAskPop();

                        ResetBasePage();
                        ResetZZPage();
                        ResetPJPage();
                        ResetFCPage();
                        ResetZDZMSPage();

                        MakeNewZDJY(); //先重新生成综述建议 
                        BindBaseInfo(""); //用户基本信息    

                        LoadZZData();//症状相关 
                        GetZYJKDA_ZYPJModel(1);//职业评价
                        GetReminderDiagnosisList();//提醒诊断(弹窗中的数据、左下角列表的数据)
                        GetDiagnosisSuggestNewList();//诊断建议列表  
                        GetFCTJXMList("");//获取复查项目列表
                        GetUserFCInfoModel();//获取当前用户复查信息 
                        GetZDZMS();
                        ChangeTap("0");

                    }, //第一个按钮回调函数 默认关闭询问框
                    fail: function () {
                        lc.closeAskPop();

                        ResetBasePage();
                        ResetZZPage();
                        ResetPJPage();
                        ResetFCPage();
                        ResetZDZMSPage();

                        BindBaseInfo(""); //用户基本信息    

                        LoadZZData();//症状相关 
                        GetZYJKDA_ZYPJModel(0);//职业评价
                        GetReminderDiagnosisList();//提醒诊断(弹窗中的数据、左下角列表的数据)
                        GetDiagnosisSuggestNewList();//诊断建议列表  
                        GetFCTJXMList("");//获取复查项目列表
                        GetUserFCInfoModel();//获取当前用户复查信息
                        GetZDZMS();
                        ChangeTap("0");

                    } //第二个按钮回调函数 默认关闭询问框
                })
            }
            else if (data['RetCode'] == "2") {
                //多行体检记录数据 先加载体检记录历史列表（点击列表的行 加载用户信息 
                var list = data['RetData'];
                LoadTJJLHistoryDataList(list);
                lc.openModal("#TJHistory");  //**** 忠善待处理
                $(".indexModalBox").addClass("hide");
            }
            else if (data['RetCode'] == "3") {

                ResetBasePage();
                ResetZZPage();
                ResetPJPage();
                ResetFCPage();
                ResetZDZMSPage();

                g_tjbh = data.TJBH; //体检编号 
                g_tjcs = data.TJCS; //体检次数    
                MakeNewZDJY(); //先重新生成综述建议 
                BindBaseInfo(""); //用户基本信息     
                LoadZZData();//症状相关 
                GetZYJKDA_ZYPJModel(0);//职业评价
                GetReminderDiagnosisList();//提醒诊断(弹窗中的数据、左下角列表的数据)
                GetDiagnosisSuggestNewList();//诊断建议列表  
                GetFCTJXMList("");//获取复查项目列表
                GetUserFCInfoModel();//获取当前用户复查信息
                GetZDZMS();
                $(".indexModalBox").addClass("hide");
                ChangeTap("0");
            }
            else if (data['RetCode'] == "4") {

                ResetBasePage();
                ResetZZPage();
                ResetPJPage();
                ResetFCPage();
                ResetZDZMSPage();

                g_tjbh = data.TJBH; //体检编号 
                g_tjcs = data.TJCS; //体检次数    
                BindBaseInfo(""); //用户基本信息    

                LoadZZData();//症状相关 
                GetZYJKDA_ZYPJModel(0);//职业评价
                GetReminderDiagnosisList();//提醒诊断(弹窗中的数据、左下角列表的数据)
                GetDiagnosisSuggestNewList();//诊断建议列表  
                GetFCTJXMList("");//获取复查项目列表
                GetUserFCInfoModel();//获取当前用户复查信息
                GetZDZMS();
                $(".indexModalBox").addClass("hide");
                ChangeTap("0");
            }
            else {
                ResetBasePage();
                ResetZZPage();
                ResetPJPage();
                ResetFCPage();
                ResetZDZMSPage();

                //异常提示
                showMsgModal(data['RetMsg'], "判断是否需要更新诊断建议和综述-异常提示");
            }
        },
        error: function (XMLHttpRequest, textStatus, errorThrown) {
            showMsgModal("状态：" + textStatus + "<br/>出错提示：" + errorThrown, "判断是否需要更新诊断建议和综述-异常提示");
        }
    });
}

/**
 * 加在体检记录数据 弹窗列表
 * @param {any} list 数据源
 */
function LoadTJJLHistoryDataList(list) {
    $("#TJHistory .daBox").html('');
    var _html = '';
    if (list != null && list.length > 0) {
        for (var i = 0; i < list.length; i++) {
            var TJBH = list[i].TJBH == null ? "" : list[i].TJBH;
            var TJCS = list[i].TJCS == null ? "" : list[i].TJCS;
            _html += '<tr ondblclick=\"LoadUserInfo(\'' + TJBH + '\',\'' + TJCS + '\')\">';
            _html += '<td style=\"width: 12%\" class=\"text-left\">' + (list[i].DJLSH == null ? "" : list[i].DJLSH) + '</td>';
            _html += '<td style=\"width: 8%\" class=\"text-left"\>' + (list[i].TJBH == null ? "" : list[i].TJBH) + '</td>';
            _html += '<td style=\"width: 8%\" class=\"text-left"\>' + (list[i].TJCS == null ? "" : list[i].TJCS) + '</td>';
            _html += '<td style=\"width: 10%\" class=\"text-left"\>' + (list[i].XM == null ? "" : list[i].XM) + '</td>';
            _html += '<td style=\"width: 6%\" class=\"text-left"\>' + GetSex(list[i].XB) + '</td>';
            _html += '<td style=\"width: 11%\" class=\"text-left"\>' + (list[i].TJRQ == null ? "" : ConvertShortDate(list[i].TJRQ)) + '</td>';
            _html += '<td style=\"width: 11%\" class=\"text-left"\>' + (list[i].JCRQ == null ? "" : ConvertShortDate(list[i].JCRQ)) + '</td>';
            _html += '<td style=\"width: 8%\" class=\"text-left"\>' + GetTJZT(list[i].SUMOVER) + '</td>';
            _html += '<td style=\"width: 21%\" class=\"text-left"\>' + list[i].SFZH + '</td>';
            _html += '</tr>';
        }
    }
    $("#TJHistory .daBox").html(_html);

}


/**
 * 判断是否需要更新综述和诊断建议
 */
function CheckIsUpdateZSAndJY() {

    //2021-09-13 WML 注销
    //ResetBasePage();
    //ResetZZPage();
    //ResetPJPage();
    //ResetFCPage();
    //ResetZDZMSPage();
    //BindBaseInfo(); //用户基本信息     
    //LoadZZData();//症状相关 
    //GetZYJKDA_ZYPJModel(1);//职业评价
    //GetReminderDiagnosisList();//提醒诊断(弹窗中的数据、左下角列表的数据)
    //GetDiagnosisSuggestNewList();//诊断建议列表  
    //GetFCTJXMList("");//获取复查项目列表
    //GetUserFCInfoModel();//获取当前用户复查信息 
    //GetZDZMS();
    //ChangeTap("0");

    $.ajax({
        type: "post",
        url: "InformationAudit.ashx",
        data: {
            "dataType": "CheckIsUpdateZSAndJY",
            "TJBH": g_tjbh,
            "TJCS": g_tjcs
        },
        dataType: "json",
        async: false,
        success: function (data) {
            if (data != "") {
                if (data['RetCode'] == "1") {
                    lc.askPop({
                        title: "提示",//标题
                        content: "该人的检查结果曾经生成过，本次是否删除原来的检查结果！", //弹窗内容
                        btn: ['是', '否'], //默认值单个按钮确认
                        success: function () {
                            lc.closeAskPop();

                            ResetBasePage();
                            ResetZZPage();
                            ResetPJPage();
                            ResetFCPage();
                            ResetZDZMSPage();

                            MakeNewZDJY(); //先重新生成综述建议 
                            BindBaseInfo(""); //用户基本信息     
                            LoadZZData();//症状相关 
                            GetZYJKDA_ZYPJModel(1);//职业评价
                            GetReminderDiagnosisList();//提醒诊断(弹窗中的数据、左下角列表的数据)
                            GetDiagnosisSuggestNewList();//诊断建议列表  
                            GetFCTJXMList("");//获取复查项目列表
                            GetUserFCInfoModel();//获取当前用户复查信息 
                            GetZDZMS();
                            ChangeTap("0");

                        }, //第一个按钮回调函数 默认关闭询问框
                        fail: function () {
                            lc.closeAskPop();

                            ResetBasePage();
                            ResetZZPage();
                            ResetPJPage();
                            ResetFCPage();
                            ResetZDZMSPage();

                            BindBaseInfo(""); //用户基本信息    

                            LoadZZData();//症状相关 
                            GetZYJKDA_ZYPJModel(0);//职业评价
                            GetReminderDiagnosisList();//提醒诊断(弹窗中的数据、左下角列表的数据)
                            GetDiagnosisSuggestNewList();//诊断建议列表  
                            GetFCTJXMList("");//获取复查项目列表
                            GetUserFCInfoModel();//获取当前用户复查信息
                            GetZDZMS();
                            ChangeTap("0");

                        } //第二个按钮回调函数 默认关闭询问框
                    })
                }
                else if (data['RetCode'] == "2") {
                    ResetBasePage();
                    ResetZZPage();
                    ResetPJPage();
                    ResetFCPage();
                    ResetZDZMSPage();

                    MakeNewZDJY(); //先重新生成综述建议 
                    BindBaseInfo(""); //用户基本信息     
                    LoadZZData();//症状相关 
                    GetZYJKDA_ZYPJModel(1);//职业评价
                    GetReminderDiagnosisList();//提醒诊断(弹窗中的数据、左下角列表的数据)
                    GetDiagnosisSuggestNewList();//诊断建议列表  
                    GetFCTJXMList("");//获取复查项目列表
                    GetUserFCInfoModel();//获取当前用户复查信息 
                    GetZDZMS();
                    ChangeTap("0");
                }
                else {
                    ResetBasePage();
                    ResetZZPage();
                    ResetPJPage();
                    ResetFCPage();
                    ResetZDZMSPage();
                    BindBaseInfo(""); //用户基本信息    

                    LoadZZData();//症状相关 
                    GetZYJKDA_ZYPJModel(0);//职业评价
                    GetReminderDiagnosisList();//提醒诊断(弹窗中的数据、左下角列表的数据)
                    GetDiagnosisSuggestNewList();//诊断建议列表  
                    GetFCTJXMList("");//获取复查项目列表
                    GetUserFCInfoModel();//获取当前用户复查信息
                    GetZDZMS();
                    ChangeTap("0");
                }

            } else {
                ResetBasePage();
                ResetZZPage();
                ResetPJPage();
                ResetFCPage();
                ResetZDZMSPage();
                BindBaseInfo(""); //用户基本信息    

                LoadZZData();//症状相关 
                GetZYJKDA_ZYPJModel(0);//职业评价
                GetReminderDiagnosisList();//提醒诊断(弹窗中的数据、左下角列表的数据)
                GetDiagnosisSuggestNewList();//诊断建议列表  
                GetFCTJXMList("");//获取复查项目列表
                GetUserFCInfoModel();//获取当前用户复查信息
                GetZDZMS();
                ChangeTap("0");
            }
        },
        error: function (XMLHttpRequest, textStatus, errorThrown) {
            showMsgModal("状态：" + textStatus + "<br/>出错提示：" + errorThrown, "职业健康档案评价-判断是否需要重新生成综述和建议-出错提示");
        }
    });
}

/**
 * 加载用户信息 当前体检编号 当前体检次数  ***
 */
function LoadUserInfo(tjbh, tjcs) {

    //【1894】20230916 CJS 加载人员时，先清空g_sugArr = []
    g_sugArr = [];

    if (g_tjbh == "" && g_tjcs == "") {
        //首次点击列表 
        $(".indexModalBox").addClass("hide");
        g_tjbh = tjbh;
        g_tjcs = tjcs;
        lc.closeModal("#TJHistory");
        CheckIsUpdateZSAndJY();
        return false;
    } else {
        if (tjbh == g_tjbh && tjcs == g_tjcs) {
            //当前点击的人就是当前操作的人，直接加载
            $(".indexModalBox").addClass("hide");
            lc.closeModal("#TJHistory");
            CheckIsUpdateZSAndJY();
            return false;
        }
        var flag0 = CheckBaseInfoPageIsUpdate();//基本信息页 
        var flag1 = CheckZZPageIsUpdate();//症状页
        var flag2 = CheckZYPJPageIsUpdate();//职业评价 
        var flag3 = CheckFCPageIsUpdate();//复查 
        var flag4 = CheckZDZMSPageIsUpdate(); //诊断证明书 
        if (flag0 == "0" && flag1 == "0" && flag2 == "0" && flag3 == "0" && flag4 == "0") {
            $(".indexModalBox").addClass("hide");
            lc.closeModal("#TJHistory");
            g_tjbh = tjbh;
            g_tjcs = tjcs;
            CheckIsUpdateZSAndJY();
            return false;
        }

        //绑定当前需要操作保存信息的用户信息的体检编号和体检次数
        $("#surBtnOut").attr("g_update_tjbh", g_tjbh);
        $("#surBtnOut").attr("g_update_tjcs", g_tjcs);
        $("#cancelOut").attr("g_update_tjbh", g_tjbh);
        $("#cancelOut").attr("g_update_tjcs", g_tjcs);

        //绑定切换后读取的用户信息的体检编号和体检次数
        $("#surBtnOut").attr("g_tjbh", tjbh);
        $("#surBtnOut").attr("g_tjcs", g_tjcs);
        $("#cancelOut").attr("g_tjbh", tjbh);
        $("#cancelOut").attr("g_tjcs", g_tjcs);

        //定位
        $("#surBtnOut").attr("g_IsFromList", "1");
        $("#cancelOut").attr("g_IsFromList", "1");

        var saveType = "0";//保存数据类型（1基本信息；2症状；3复查；4诊断证明书）
        var msg = "";
        var flag = "0";
        if (flag0 == "1") {
            flag = "1";
            msg = "“基本信息”有数据未保存，是否保存?";
            saveType = "0";
        } else if (flag1 == "1") {
            flag = "1";
            msg = "“症状”有数据未保存，是否保存?";
            saveType = "1";
        }
        else if (flag2 == "1") {
            flag = "1";
            msg = "当前人员“职业评价”有数据未保存，是否保存?";
            saveType = "2";
        }
        else if (flag3 == "1") {
            flag = "1";
            msg = "当前人员“复查”有数据未保存，是否保存?";
            saveType = "3";
        }
        else if (flag4 == "1") {
            flag = "1";
            msg = "当前人员“诊断证明书”有数据未保存，是否保存?";
            saveType = "4";
        }
        if (flag == "1") {
            $("#OutModal .remoText").text(msg);
            $("#surBtnOut").attr("saveType", saveType);
            $("#surBtnOut").attr("changeone", "1");

            $("#cancelOut").attr("saveType", saveType);
            $("#cancelOut").attr("changeone", "1");

            lc.openModal("#OutModal");
        }
    }
}

//【1891】202303 CJS 读取档案信息的时间
var TimeOfGetInfo = null;
/**绑定基本信息（TJBH体检编号 TJCS体检次数） */
function BindBaseInfo(retr_yhys) {
    if (g_tjbh == "" && g_tjcs == "") {
        return false;
    }

    //【1894】20230920 CJS 加载人员时，先清空g_sugArr = []
    g_sugArr = [];

    $.ajax({
        type: "post",
        url: "InformationAudit.ashx",
        data: {
            "dataType": "GetZYJKDAPJUserInfoModel",
            "TJBH": g_tjbh,
            "TJCS": g_tjcs
        },
        dataType: "json",
        async: false,
        success: function (data) {
            if (data.RetCode == "1") {
                if (data.RetData != null) {
                    var BaseInfoModel = data.RetData;

                    //【1891】202303 CJS 记录下读取档案信息的时间，保存职业史的时候回传
                    TimeOfGetInfo = BaseInfoModel.TimeOfGetInfo;

                    //【1892】202304 CJS 评价结论-是否复查
                    var PJ_FC = BaseInfoModel.PJ_FC;
                    if (PJ_FC == "1") {
                        $("#tarNav_liReview").show();
                    }
                    else {
                        $("#tarNav_liReview").hide();
                    }

                    //头像
                    if (BaseInfoModel.PicPath != null && BaseInfoModel.PicPath != "" && BaseInfoModel.PicPath != undefined) {
                        $("#PicPath").attr("src", BaseInfoModel.PicPath);
                    } else {
                        $("#PicPath").attr("src", "Image/headerNull.jpg");
                    }
                    //审核按钮
                    $("#ShenHe").html(BaseInfoModel.AuditStatus == 0 ? "审核" : "撤销审核");
                    g_auditStatus = BaseInfoModel.AuditStatus;//0未审核  1已审核
                    var SUMOVER = BaseInfoModel.SUMOVER;//状态（0未检 1已评价 2在检 3待评价） 
                    //状态图片
                    switch (SUMOVER) {
                        case "0"://未检
                            $("#sumoverImage").attr("src", "Image/statTop1.png");
                            break;
                        case "2":
                            $("#sumoverImage").attr("src", "Image/statTop2.png");
                            break;
                        case "3":
                            $("#sumoverImage").attr("src", "Image/statTop3.png");
                            break;
                        case "1":
                            $("#sumoverImage").attr("src", "Image/statTop4.png");
                            break;
                    }
                    g_sumover = SUMOVER;
                    g_IsTJ = "1";
                    if (BaseInfoModel.DWBH == "0000") {
                        g_IsTJ = "0";
                    }
                    //头部信息
                    $("#name").text(BaseInfoModel.XM);
                    $("#tjbh").text("体检编号：" + BaseInfoModel.TJBH);
                    $("#unitName").text("单位：" + BaseInfoModel.DWMC);
                    $("#SetMealName").text("体检套餐：" + BaseInfoModel.TJTCMC);
                    $("#tjcs").text("体检次数：" + BaseInfoModel.TJCS + "次");
                    $("#gender").text("性别：" + BaseInfoModel.XB);
                    $("#age").text("年龄：" + BaseInfoModel.Age);
                    $("#tjlx").text("体检类型：" + BaseInfoModel.TJLBMC);

                    g_sex = "%";
                    if (BaseInfoModel.XB == "男") {
                        g_sex = "1";
                    } else if (BaseInfoModel.XB == "女") {
                        g_sex = "0";
                    } if (BaseInfoModel.XB == "不详") {
                        g_sex = "%";
                    }
                    //设置有害因素弹窗输入框值
                    $(".JBXX_SearchStr").attr("_tjbh", BaseInfoModel.TJBH)
                    $(".JBXX_SearchStr").attr("_tjcs", BaseInfoModel.TJCS)

                    //读取所有的有害因素（可以编辑的和不可以编辑的）
                    if (BaseInfoModel.AllYHYSName != null && BaseInfoModel.AllYHYSName != "") {
                        $("#yhys").attr("title", BaseInfoModel.AllYHYSName);
                        $("#yhys").text("有害因素：" + BaseInfoModel.AllYHYSName);
                    }


                    //基本信息
                    $("#XM").val(BaseInfoModel.XM);//姓名
                    $("#Age").val(BaseInfoModel.Age);//年龄
                    if (BaseInfoModel.ZGL != null && BaseInfoModel.ZGL != '') {
                        var ZGL_N = BaseInfoModel.ZGL.split(',')[0];//总工龄-年
                        $("#ZGL_N").val(ZGL_N);
                        var ZGL_Y = BaseInfoModel.ZGL.split(',')[1];//总工龄-月
                        $("#ZGL_Y").val(ZGL_Y);
                    }
                    //出生日期
                    if (BaseInfoModel.CSNYR != null && BaseInfoModel.CSNYR != '') {
                        $("#CSNYR").val(BaseInfoModel.CSNYR);
                    }
                    //开始接害日期 liteng 20250213
                    if (BaseInfoModel.JHRQ != null && BaseInfoModel.JHRQ != '') {
                        $("#JHRQ").val(BaseInfoModel.JHRQ);
                    }
                    //性别（0女 1男 %不详）实体返回中文
                    if (BaseInfoModel.XB != null && BaseInfoModel.XB != '') {
                        $("#XB").val(BaseInfoModel.XB);
                        g_xb = "";
                        switch (BaseInfoModel.XB) {
                            case "男":
                                g_xb = "1";
                                break;
                            case "女":
                                g_xb = "0";
                                break;
                            default:
                                g_xb = "%";
                                break;
                        }
                    }
                    //填表日期 
                    if (BaseInfoModel.TBRQ != null && BaseInfoModel.TBRQ != '') {
                        $("#TBRQ").val(BaseInfoModel.TBRQ);
                    }

                    if (BaseInfoModel.JSGL != null && BaseInfoModel.JSGL != '') {
                        var JSGL_N = BaseInfoModel.JSGL.split(',')[0];//接害工龄-年
                        $("#JHGL_N").val(JSGL_N);
                        var JSGL_Y = BaseInfoModel.JSGL.split(',')[1];//接害工龄-月
                        $("#JHGL_Y").val(JSGL_Y);
                    }

                    //工种
                    if (BaseInfoModel.GZBH != null && BaseInfoModel.GZBH != "" && BaseInfoModel.GZMC != null && BaseInfoModel.GZMC != '') {
                        $("#GZText").text(BaseInfoModel.GZMC);
                        $("#GZText").attr("data-id", BaseInfoModel.GZBH);
                    }

                    //单位名称 
                    if (BaseInfoModel.DWMC != null && BaseInfoModel.DWMC != '') {
                        $("#DWMC").val(BaseInfoModel.DWMC);
                    }
                    //联系方式
                    if (BaseInfoModel.LXFS != null && BaseInfoModel.LXFS != '') {
                        $("#LXFS").val(BaseInfoModel.LXFS);
                    }
                    //体检类别
                    if (BaseInfoModel.TJLBBH != null && BaseInfoModel.TJLBBH != "" && BaseInfoModel.TJLBMC != null && BaseInfoModel.TJLBMC != '') {
                        $("#TJLBText").text(BaseInfoModel.TJLBMC);
                        $("#TJLBText").attr("data-id", BaseInfoModel.TJLBBH);
                    }
                    //车间
                    if (BaseInfoModel.CJBH != null && BaseInfoModel.CJBH != "" && BaseInfoModel.CJMC != null && BaseInfoModel.CJMC != '') {
                        $("#CJText").text(BaseInfoModel.CJMC);
                        $("#CJText").attr("data-id", BaseInfoModel.CJBH);
                    }

                    //工号 
                    if (BaseInfoModel.GH != null && BaseInfoModel.GH != '') {
                        $("#GH").val(BaseInfoModel.GH);
                    }


                    if (retr_yhys != "0") {//增加判断，有时不需要重新刷新有害因素
                        //有害因素 
                        $("#YHYSBox").html("");
                        var yhysHtml = '';
                        if (BaseInfoModel.YHYSList != null) {
                            var yhysBHStr = "";//用户所有的有害因素编号 多个#分隔
                            var yhysNameStr = "";//有害因素有害因素名称 多个#分隔
                            var yhysUpdateFlag = "";//有害因素能否删除的标识（0不能删除 1可以删除） 多个#分隔
                            var YHYSList = BaseInfoModel.YHYSList;
                            for (var i = 0; i < YHYSList.length; i++) {
                                var YHYSBH = YHYSList[i].YHYSBH;
                                var YHYSName = YHYSList[i].YHYSName;
                                var UpdateFlag = "1";//hurm 20250623 YHYSList[i].UpdateFlag;//是否可以删除（0不可以 1可以）
                                if (YHYSBH != "" && YHYSBH != undefined && YHYSBH != null && YHYSName != "" && YHYSName != undefined && YHYSName != null) {
                                    yhysBHStr += YHYSBH + "#";
                                    yhysNameStr += YHYSName + "#";
                                    yhysUpdateFlag += UpdateFlag + "#";
                                    if (UpdateFlag == "0") {
                                        //不能删除的
                                        yhysHtml += '<div class="border1" yhysBH="' + YHYSBH + '" title="' + YHYSName + '" UpdateFlag="0" YHYSName="' + YHYSName + '" >' + YHYSName + '</div>';
                                        //添加到全局 不可以编辑的有害要素中去
                                        AllSelectedYHYSArry.push({ BH: YHYSBH, Name: YHYSName, UpdateFlag: '0' });
                                    } else {
                                        //可以删除
                                        yhysHtml += '<div class="border1" yhysBH="' + YHYSList[i].YHYSBH + '" UpdateFlag="1" YHYSName="' + YHYSList[i].YHYSName + '" >';
                                        yhysHtml += '<div class="border1_left" title="' + YHYSList[i].YHYSName + '" >' + YHYSList[i].YHYSName + '</div>';
                                        yhysHtml += '<div class="border1_right cleacX">×</div>';
                                        yhysHtml += '</div>';
                                        //添加到全局 已选择的有害要素中去
                                        AllSelectedYHYSArry.push({ BH: YHYSBH, Name: YHYSName, UpdateFlag: '1' });
                                    }
                                }
                            }
                            $("#AddYHYS").attr("yhysBH", yhysBHStr);
                            $("#AddYHYS").attr("yhysName", yhysNameStr);
                            $("#AddYHYS").attr("yhysUpdateFlag", yhysUpdateFlag);
                            $("#AddYHYS").attr("data-id", yhysBHStr);//绑定当前选中的值（多个#分隔）

                            $("#XZJL").attr("yhys-id", yhysBHStr);
                            $("#xzjlBox .Search").attr("yhys-id", yhysBHStr);
                        }
                        $("#YHYSBox").html(yhysHtml);
                    }

                    //职业史
                    $("#ZyS .daBox").html('');
                    if (BaseInfoModel.ZYSList != null) {
                        var zysHtml = '';
                        for (var i = 0; i < BaseInfoModel.ZYSList.length; i++) {
                            
                            var zysModel = BaseInfoModel.ZYSList[i];
                            //hurm 20250813
                            if (i == 0) {
                                if (IsEmpty(zysModel.QSRQ) == false) {
                                    $('#JHRQ').val(ConvertShortDate(zysModel.QSRQ));
                                }
                            }
                            zysHtml += '<tr index="' + i + '">';
                            zysHtml += '<td style="width: 6%">' + (IsEmpty(zysModel.QSRQ) == true ? "" : ConvertShortDate(zysModel.QSRQ)) + '</td>';
                            zysHtml += '<td style="width:6%">' + (IsEmpty(zysModel.ZZRQ) == true ? "" : ConvertShortDate(zysModel.ZZRQ)) + '</td>';
                            zysHtml += '<td style="width:17%;" class="textLef">' + zysModel.GZDW + '</td>';
                            zysHtml += '<td style="width:6%;" class="textLef">' + zysModel.CJ + '</td>';
                            zysHtml += '<td style="width:6%;" class="textLef">' + zysModel.GZ + '</td>';

                            if (zysModel.YHYSName != "" && zysModel.YHYSName != undefined) {
                                if (zysModel.YHYSName.length > 18) {
                                    zysHtml += '<td style="width:17%;" class="textLef" yhysBH="' + zysModel.YHYS + '" YHYSName="' + zysModel.YHYSName + '" title="' + zysModel.YHYSName + '" >' + zysModel.YHYSName.substring(0, 18) + '...' + '</td>';
                                } else {
                                    zysHtml += '<td style="width:17%;" class="textLef" yhysBH="' + zysModel.YHYS + '" YHYSName="' + zysModel.YHYSName + '" title="' + zysModel.YHYSName + '">' + zysModel.YHYSName + '</td>';
                                }
                            } else {
                                zysHtml += '<td style="width:17%;" class="textLef" yhysBH="' + zysModel.YHYS + '" >' + zysModel.YHYSName + '</td>';
                            }
                            zysHtml += '<td style="width:11%;" class="textLef">' + zysModel.FHCS + '</td>';
                            zysHtml += '<td style="width:5%" class="textLef">' + (IsEmpty(zysModel.GL) == true ? "" : (zysModel.GL.split(',')[0] + '年' + zysModel.GL.split(',')[1] + '月')) + '</td>';
                            zysHtml += '<td style="width: 9%;" class="JYTd tdNone" id="HeaderLastTd">';
                            zysHtml += '<a class="blue zyEdite" index="' + i + '" data-id="' + zysModel.ID + '">编辑</a>';
                            zysHtml += '<a class="red zyRemove" index="' + i + '" data-id="' + zysModel.ID + '">删除</a>';
                            zysHtml += '</td>';
                            zysHtml += '</tr>';
                        }
                        $("#ZyS .daBox").html(zysHtml);
                    }


                    //病史
                    //急慢性职业病史
                    if (BaseInfoModel.JBMCBH != null && BaseInfoModel.JBMCBH != "" && BaseInfoModel.JBMC != null && BaseInfoModel.JBMC != '') {
                        $("#JBMCText").text(BaseInfoModel.JBMC);
                        $("#JBMCText").attr("data-id", BaseInfoModel.JBMCBH);
                    }
                    //诊断日期
                    if (BaseInfoModel.ZDRQ != null && BaseInfoModel.ZDRQ != '') {
                        $("#ZDRQ").val(BaseInfoModel.ZDRQ);
                    }

                    //是否痊愈
                    if (BaseInfoModel.SFQY != null && BaseInfoModel.SFQY != '') {
                        switch (BaseInfoModel.SFQY) {
                            case "":
                            case "-1":
                                $(".SFQY span").removeClass("lcRadioTrue").addClass("lcRadioFalse");
                                break;
                            case "0":
                                $(".SFQY span").removeClass("lcRadioTrue").addClass("lcRadioFalse");
                                $(".SFQY span").eq(1).addClass("lcRadioTrue");
                                break;
                            case "1":
                                $(".SFQY span").removeClass("lcRadioTrue").addClass("lcRadioFalse");
                                $(".SFQY span").eq(0).addClass("lcRadioTrue");
                                break;
                        }

                        $("#SFQY2").val(BaseInfoModel.SFQY);
                    }
                    //诊断单位
                    if (BaseInfoModel.ZDDW != null && BaseInfoModel.ZDDW != '') {
                        $("#ZDDW").val(BaseInfoModel.ZDDW);
                    }
                    //既往病史
                    if (BaseInfoModel.JWS != null && BaseInfoModel.JWS != '') {
                        $("#JWS").val(BaseInfoModel.JWS);
                        var num1 = BaseInfoModel.JWS.split("").length;
                        $(".numjwbs").text(num1);
                    }
                    //其他病史
                    if (BaseInfoModel.QT != null && BaseInfoModel.QT != '') {
                        $("#QT").val(BaseInfoModel.QT);
                        var num2 = BaseInfoModel.QT.split("").length;
                        $(".numqtbs").text(num2);
                    }
                    //生育史(性别 男性 不详 隐藏)
                    var Sex = BaseInfoModel.XB;
                    if (Sex == "男" | Sex == "不详") {
                        //清空“月经史”相关
                        $("#CCNL").val("");
                        $("#JQ").val("");
                        $("#ZQ").val("");
                        $("#TJNL").val("");

                        //隐藏“月经史”板块
                        $(".jbxxTarBar .YJS").css("display", "none");

                        //清空“生育史”相关
                        $("#XYZN").val("");
                        $("#LCCS").val("");
                        $("#ZCCS").val("");
                        $("#SCCS").val("");
                        $("#YCTC").val("");
                        //隐藏“生育史”板块
                        $(".jbxxTarBar .SYS").css("display", "none");

                        $(".jbxxTarBar .JJS .titleCommen").text("四、烟酒史");
                    }
                    else {

                        //初潮年龄
                        if (BaseInfoModel.CCNL != null && BaseInfoModel.CCNL != '') {
                            $("#CCNL").val(BaseInfoModel.CCNL);
                        }
                        //经期天数
                        if (BaseInfoModel.JQ != null && BaseInfoModel.JQ != '') {
                            $("#JQ").val(BaseInfoModel.JQ);
                        }

                        //月经周期
                        if (BaseInfoModel.ZQ != null && BaseInfoModel.ZQ != '') {
                            $("#ZQ").val(BaseInfoModel.ZQ);
                        }

                        //停经年龄
                        if (BaseInfoModel.TJNL != null && BaseInfoModel.TJNL != '') {
                            $("#TJNL").val(BaseInfoModel.TJNL);
                        }

                        //现有子女
                        if (BaseInfoModel.XYZN != null && BaseInfoModel.XYZN != '') {
                            $("#XYZN").val(BaseInfoModel.XYZN);
                        }
                        //流产次数
                        if (BaseInfoModel.LCCS != null && BaseInfoModel.LCCS != '') {
                            $("#LCCS").val(BaseInfoModel.LCCS);
                        }
                        //早产次数
                        if (BaseInfoModel.ZCCS != null && BaseInfoModel.ZCCS != '') {
                            $("#ZCCS").val(BaseInfoModel.ZCCS);
                        }
                        //死产次数
                        if (BaseInfoModel.SCCS != null && BaseInfoModel.SCCS != '') {
                            $("#SCCS").val(BaseInfoModel.SCCS);
                        }
                        //异常胎次
                        if (BaseInfoModel.YCTC != null && BaseInfoModel.YCTC != '') {
                            $("#YCTC").val(BaseInfoModel.YCTC);
                        }
                        $(".jbxxTarBar .SYS").css("display", "block");
                        $(".jbxxTarBar .YJS").css("display", "block");
                        $(".jbxxTarBar .JJS .titleCommen").text("六、烟酒史");
                    }
                    //烟酒史
                    $(".JJS .smokeTimeTitle span").removeClass("lcRadioTrue").addClass("lcRadioFalse");
                    $("#XYSL").val("");
                    $("#XYNL").val("");
                    $("#XYYS").val("");  //20240627 hjt
                    //0不吸烟 1偶尔吸 2经常吸 
                    var SFXY = BaseInfoModel.SFXY;
                    SFXY = SFXY == null ? "" : SFXY;
                    if (SFXY != null && SFXY != "") {
                        $(".JJS .smokeTimeTitle span").removeClass("lcRadioTrue").addClass("lcRadioFalse");
                        //$(".JJS .smokeTimeTitle").find("span").eq(parseInt(SFXY)).removeClass("lcRadioFalse").addClass("lcRadioTrue");
                        //hurm 20260106
                        $(".JJS .smokeTimeTitle").find("span[data-value='" + SFXY + "']").removeClass("lcRadioFalse").addClass("lcRadioTrue");
                        if (parseInt(SFXY) > 0) {
                            $("#XYSL").attr("disabled", false);
                            $("#XYNL").attr("disabled", false);
                            $("#XYYS").attr("disabled", false); //20240627 hjt
                        } else {
                            $("#XYSL").attr("disabled", true);
                            $("#XYNL").attr("disabled", true);
                            $("#XYYS").attr("disabled", true);
                        }
                        //吸烟数量
                        if (BaseInfoModel.XYSL != null && BaseInfoModel.XYSL != '') {
                            $("#XYSL").val(BaseInfoModel.XYSL);
                        }
                        //吸烟年龄
                        if (BaseInfoModel.XYNL != null && BaseInfoModel.XYNL != '') {
                            $("#XYNL").val(BaseInfoModel.XYNL);
                        }
                        //吸烟年龄(月份) //20240627 hjt
                        if (BaseInfoModel.XYYS != null && BaseInfoModel.XYYS != '') {
                            $("#XYYS").val(BaseInfoModel.XYYS);
                        }
                    }
                    $(".JJS .drinkTimeTitle span").removeClass("lcRadioTrue").addClass("lcRadioFalse");
                    $("#YJSL").val("");
                    $("#YJSJ").val("");
                    $("#YJYF").val(""); //20240627 hjt
                    //0不饮酒 1偶尔饮 2经常饮
                    var SFYJ = BaseInfoModel.SFYJ;
                    SFYJ = SFYJ == null ? "" : SFYJ;
                    if (SFYJ != null && SFYJ != "") {
                        $(".JJS .drinkTimeTitle span").removeClass("lcRadioTrue").addClass("lcRadioFalse");
                        $(".JJS .drinkTimeTitle").find("span").eq(parseInt(SFYJ)).removeClass("lcRadioFalse").addClass("lcRadioTrue");
                        if (BaseInfoModel.SFXY > 0) {
                            $("#YJSL").attr("disabled", false);
                            $("#YJSJ").attr("disabled", false);
                            $("#YJYF").attr("disabled", false); //20240627 hjt
                        } else {
                            $("#YJSL").attr("disabled", true);
                            $("#YJSJ").attr("disabled", true);
                            $("#YJYF").attr("disabled", true);
                        }
                        //饮酒数量
                        if (BaseInfoModel.YJSL != null && BaseInfoModel.YJSL != '') {
                            $("#YJSL").val(BaseInfoModel.YJSL);
                        }
                        //饮酒年龄
                        if (BaseInfoModel.YJSJ != null && BaseInfoModel.YJSJ != '') {
                            $("#YJSJ").val(BaseInfoModel.YJSJ);
                        }
                        //饮酒年龄(月份) //20240627 hjt
                        if (BaseInfoModel.YJYF != null && BaseInfoModel.YJYF != '') {
                            $("#YJYF").val(BaseInfoModel.YJYF);
                        }

                    }

                    // windsurf by 20260106 多次体检时自动代入上一次体检数据
                    if (BaseInfoModel.TJCS > 1) {
                        AutoFillPreviousData(BaseInfoModel.TJBH, BaseInfoModel.TJCS);
                    }

                    //设置按钮状态
                    SetButtonStyle_InputStatus();
                    BindOldBaseInfoData(BaseInfoModel);//绑定当前数据到旧数据，用于判断用户是否修改页面数据

                    //初始化 急慢性职业病-为无的情况
                    if (BaseInfoModel.JBMCBH == "无" || BaseInfoModel.JBMCBH == "0") {
                        BS_SetGray()
                    } else {
                        BS_ClearGray()
                    }
                }
            }
        },
        error: function (XMLHttpRequest, textStatus, errorThrown) {
            showMsgModal("状态：" + textStatus + "<br/>出错提示：" + errorThrown, "获取基本信息异常提示");
        }
    });
}

//获取有害要素弹窗列表数据
//searchStr 检索条件（名称）
//YHYSBHArry 有害要素编号数组 已选的有害要素编号集合
//“有害因素”不可编辑部分【弹窗中这些有害因素不能选择】 读取的是 TJ_ZYB_RYXX.DHQK（如果TJ_ZYB_RYXX为空，读取TJ_DWTJYDDJB.YHYS）
function GetYHYSList(searchStr, YHYSBHArry) {
    $.ajax({
        type: "post",
        url: "InformationAudit.ashx",
        data: {
            "dataType": "GetYHYSList",
            "TJBH": g_tjbh,
            "TJCS": g_tjcs,
            "searchStr": searchStr
        },
        dataType: "json",
        async: false,
        success: function (data) {
            if (data['RetCode'] == "1") {
                var list = data['RetData'];
                $("#YHYSModalTable table").html('');
                $("#YHModal .YHYSSearchStr").attr("SearchType", "ZYJKDA_SH_YHYS");
                $("#YHModal .YHYSSearchStr").attr("_tjbh", g_tjbh);
                $("#YHModal .YHYSSearchStr").attr("_tjcs", g_tjcs);

                //将当前已勾选的添加到检索框自定义属性
                if (AllSelectedYHYSArry.length > 0) {
                    var yhysSelected = "";
                    $(AllSelectedYHYSArry).each(function (i, v) {
                        yhysSelected += v.BH + "#";
                    });
                    if (yhysSelected != "") {
                        yhysSelected = yhysSelected.substring(0, yhysSelected.length - 1);
                    }
                    $("#YHModal .YHYSSearchStr").attr("data-id", yhysSelected);
                }
                var _html = '';
                if (list != null && list.length > 0) {
                    for (var i = 0; i < list.length; i++) {
                        //hurm 20250623屏蔽
                        //if (list[i].UpdateFlag == 0) {
                        //    //不可取消勾选状态的行
                        //    _html += '<tr class="NotCanSelected" UpdateFlag="' + list[i].UpdateFlag + '">';
                        //    _html += '<td class="wid10">';
                        //    _html += '<label><span class="lcCheckBoxTrue" name="checkbox" UpdateFlag="' + list[i].UpdateFlag + '" data-id="' + list[i].BH + '" data-text="' + list[i].MC + '"></span></label>';
                        //    _html += '</td > ';
                        //    _html += '<td class="text-left" UpdateFlag="' + list[i].UpdateFlag + '">' + list[i].MC + '</td>';
                        //    _html += '</tr >';

                        //} else {

                        var checkedFlag = 0;//选中状态 1选中
                        if (YHYSBHArry != null && YHYSBHArry.length > 0) {
                            for (var j = 0; j < YHYSBHArry.length; j++) {
                                if (YHYSBHArry[j].BH == list[i].BH) { checkedFlag = 1 }
                            }
                        }
                        if (checkedFlag == 1) {
                            _html += '<tr UpdateFlag="' + list[i].UpdateFlag + '" class="trActive" >';
                        } else {
                            _html += '<tr UpdateFlag="' + list[i].UpdateFlag + '"  >';
                        }
                        _html += '<td class="wid10">';

                        if (checkedFlag == 1) {
                            _html += '<label><span class="lcCheckBoxTrue" name="checkbox" UpdateFlag="' + list[i].UpdateFlag + '" data-id="' + list[i].BH + '" data-text="' + list[i].MC + '"></span></label>';
                        } else {
                            _html += '<label><span class="lcCheckBoxFalse" name="checkbox" UpdateFlag="' + list[i].UpdateFlag + '" data-id="' + list[i].BH + '" data-text="' + list[i].MC + '"></span></label>';
                        }

                        _html += '</td > ';
                        _html += '<td class="text-left" UpdateFlag="' + list[i].UpdateFlag + '">' + list[i].MC + '</td>';
                        _html += '</tr >';

                        //}
                    }
                }
                $("#YHYSModalTable table").html(_html);
            }
            else {
                showMsgModal(data['RetMsg'], "异常提示");
            }
        },
        error: function (XMLHttpRequest, textStatus, errorThrown) {
            showMsgModal("状态：" + textStatus + "<br/>出错提示：" + errorThrown, "获取有害因素异常提示");
        }
    });
}

////hurm 20251009 
////获取有害要素弹窗列表数据
////searchStr 检索条件（名称）
////YHYSBHArry 有害要素编号数组 已选的有害要素编号集合
////“有害因素”不可编辑部分【弹窗中这些有害因素不能选择】 读取的是 TJ_ZYB_RYXX.DHQK（如果TJ_ZYB_RYXX为空，读取TJ_DWTJYDDJB.YHYS）
//function GetHZYSList(searchStr, HZYSBHArry) {
//    $.ajax({
//        type: "post",
//        url: "InformationAudit.ashx",
//        data: {
//            "dataType": "GetGZRY_HZYSList",
//            "TJBH": g_tjbh,
//            "TJCS": g_tjcs,
//            "searchStr": searchStr
//        },
//        dataType: "json",
//        async: false,
//        success: function (data) {
//            if (data['RetCode'] == "1") {
//                var list = data['RetData'];
//                $("#HZYSModalTable table").html('');
//                $("#HZYSModal .HZYSSearchStr").attr("SearchType", "HZYS");
//                $("#HZYSModal .HZYSSearchStr").attr("_tjbh", g_tjbh);
//                $("#HZYSModal .HZYSSearchStr").attr("_tjcs", g_tjcs);

//                ////将当前已勾选的添加到检索框自定义属性
//                //if (AllSelectedHZYSArry.length > 0) {
//                //    var yhysSelected = "";
//                //    $(AllSelectedHZYSArry).each(function (i, v) {
//                //        yhysSelected += v.BH + "#";
//                //    });
//                //    if (yhysSelected != "") {
//                //        yhysSelected = yhysSelected.substring(0, yhysSelected.length - 1);
//                //    }
//                //    $("#HZYSModal .HZYSSearchStr").attr("data-id", yhysSelected);
//                //}
//                var _html = '';
//                if (list != null && list.length > 0) {
//                    for (var i = 0; i < list.length; i++) {

//                        var checkedFlag = 0;//选中状态 1选中
//                        if (HZYSBHArry != null && HZYSBHArry.length > 0) {
//                            for (var j = 0; j < HZYSBHArry.length; j++) {
//                                if (HZYSBHArry[j].BH == list[i].GKHM) { checkedFlag = 1 }
//                            }
//                        }
//                        if (checkedFlag == 1) {
//                            _html += '<tr UpdateFlag="1" class="trActive" >';
//                        } else {
//                            _html += '<tr UpdateFlag="1"  >';
//                        }
//                        _html += '<td class="wid10">';

//                        if (checkedFlag == 1) {
//                            _html += '<label><span class="lcCheckBoxTrue" name="checkbox" UpdateFlag="1" data-id="' + list[i].GKHM + '" data-text="' + list[i].XM + '"></span></label>';
//                        } else {
//                            _html += '<label><span class="lcCheckBoxFalse" name="checkbox" UpdateFlag="1" data-id="' + list[i].GKHM + '" data-text="' + list[i].XM + '"></span></label>';
//                        }

//                        _html += '</td > ';
//                        _html += '<td class="text-left" UpdateFlag="1">' + list[i].XM + '</td>';
//                        _html += '</tr >';

//                    }
//                }
//                $("#HZYSModalTable table").html(_html);
//            }
//            else {
//                showMsgModal(data['RetMsg'], "异常提示");
//            }
//        },
//        error: function (XMLHttpRequest, textStatus, errorThrown) {
//            showMsgModal("状态：" + textStatus + "<br/>出错提示：" + errorThrown, "获取汇总医生异常提示");
//        }
//    });
    
//}

//添加建议内容 2024年6月28日 dengsp
function GetJYList(searchStr, YHYSBHArry) {
    $.ajax({
        type: "post",
        url: "InformationAudit.ashx",
        data: {
            "dataType": "GetJYList",
            "TJBH": g_tjbh,
            "TJCS": g_tjcs,
            "searchStr": searchStr
        },
        dataType: "json",
        async: false,
        success: function (data) {
            if (data['RetCode'] == "1") {
                var list = data['RetData'];
                $("#TJJYModalTable table").html('');
                $("#TJJYSearchStr").attr("SearchType", "ZYJKDA_SH_YHYS");
                $("#TJJYSearchStr").attr("_tjbh", g_tjbh);
                $("#TJJYSearchStr").attr("_tjcs", g_tjcs);

                //将当前已勾选的添加到检索框自定义属性
                if (AllSelectedYHYSArry.length > 0) {
                    var yhysSelected = "";
                    $(AllSelectedYHYSArry).each(function (i, v) {
                        yhysSelected += v.BH + "#";
                    });
                    if (yhysSelected != "") {
                        yhysSelected = yhysSelected.substring(0, yhysSelected.length - 1);
                    }
                    $("#TJJYSearchStr").attr("data-id", yhysSelected);
                }
                var _html = '';
                if (list != null && list.length > 0) {
                    for (var i = 0; i < list.length; i++) {
                        if (list[i].UpdateFlag == 0) {
                            //不可取消勾选状态的行
                            _html += '<tr class="NotCanSelected" UpdateFlag="' + list[i].UpdateFlag + '">';
                            _html += '<td class="wid10">';
                            _html += '<label><span class="lcCheckBoxTrue" name="checkbox" UpdateFlag="' + list[i].UpdateFlag + '" data-id="' + list[i].BH + '" data-text="' + list[i].MC + '"></span></label>';
                            _html += '</td > ';
                            _html += '<td class="text-left" UpdateFlag="' + list[i].UpdateFlag + '">' + list[i].MC + '</td>';
                            _html += '</tr >';

                        } else {

                            var checkedFlag = 0;//选中状态 1选中
                            if (YHYSBHArry != null && YHYSBHArry.length > 0) {
                                for (var j = 0; j < YHYSBHArry.length; j++) {
                                    if (YHYSBHArry[j].BH == list[i].BH) { checkedFlag = 1 }
                                }
                            }
                            if (checkedFlag == 1) {
                                _html += '<tr UpdateFlag="' + list[i].UpdateFlag + '" class="trActive" >';
                            } else {
                                _html += '<tr UpdateFlag="' + list[i].UpdateFlag + '"  >';
                            }
                            _html += '<td class="wid10">';

                            if (checkedFlag == 1) {
                                _html += '<label><span class="lcCheckBoxTrue" name="checkbox" UpdateFlag="' + list[i].UpdateFlag + '" data-id="' + list[i].BH + '" data-text="' + list[i].MC + '"></span></label>';
                            } else {
                                _html += '<label><span class="lcCheckBoxFalse" name="checkbox" UpdateFlag="' + list[i].UpdateFlag + '" data-id="' + list[i].BH + '" data-text="' + list[i].MC + '"></span></label>';
                            }

                            _html += '</td > ';
                            _html += '<td class="text-left" UpdateFlag="' + list[i].UpdateFlag + '">' + list[i].MC + '</td>';
                            _html += '</tr >';

                        }
                    }
                }
                $("#TJJYModalTable table").html(_html);
            }
            else {
                showMsgModal(data['RetMsg'], "异常提示");
            }
        },
        error: function (XMLHttpRequest, textStatus, errorThrown) {
            showMsgModal("状态：" + textStatus + "<br/>出错提示：" + errorThrown, "获取建议异常提示");
        }
    });
}

/**
 * 职业史 起始时间和终止时间 change 计算工龄 年月 
 */
function pickFun(dp) {
    //计算工龄相差数 
    var start = $("#startDate").val();
    var end = $("#endDate").val();
    if (start != "" && start != undefined && start != null && end != "" && end != undefined && end != null) {
        var str = DateDiff(start, end);
        var year = str.split(',')[0];
        var month = str.split(',')[1];
        $(".workeYears").val(year);
        $(".workeMomse").val(month);
        //var str = getDiffYmdBetweenDate(start, end);
        //if (str != "" && str != null && str != undefined) {
        //    var dateModel = str;
        //    var year = dateModel.y;
        //    var month = dateModel.m;
        //    var day = dateModel.d;

        //    if (day > 0) {
        //        month++;
        //    }
        //    if (month > 12) {
        //        month = 12;
        //        year++;
        //    }
        //    alert("year:" + year + "..month:" + month + "..day:" + day);
        //    $(".workeYears").val(year);
        //    $(".workeMomse").val(month);
        //}
    }
}

/**
 * 计算时间差  返回年月日
 * @param {any} sDate1 起始时间
 * @param {any} sDate2 结束时间
 */
var getDiffYmdBetweenDate = function (sDate1, sDate2) {
    var fixDate = function (sDate) {
        var aD = sDate.split('-');
        for (var i = 0; i < aD.length; i++) {
            aD[i] = fixZero(parseInt(aD[i]));
        }
        return aD.join('-');
    };
    var fixZero = function (n) {
        return n < 10 ? '0' + n : n;
    };
    var fixInt = function (a) {
        for (var i = 0; i < a.length; i++) {
            a[i] = parseInt(a[i]);
        }
        return a;
    };
    var getMonthDays = function (y, m) {
        var aMonthDays = [0, 31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
        if ((y % 400 == 0) || (y % 4 == 0 && y % 100 != 0)) {
            aMonthDays[2] = 29;
        }
        return aMonthDays[m];
    };
    var checkDate = function (sDate) {
    };
    var y = 0;
    var m = 0;
    var d = 0;
    var sTmp;
    var aTmp;
    sDate1 = fixDate(sDate1);
    sDate2 = fixDate(sDate2);
    if (sDate1 > sDate2) {
        sTmp = sDate2;
        sDate2 = sDate1;
        sDate1 = sTmp;
    }
    var aDate1 = sDate1.split('-');
    aDate1 = fixInt(aDate1);
    var aDate2 = sDate2.split('-');
    aDate2 = fixInt(aDate2);
    //计算相差的年份
    /*aTmp = [aDate1[0]+1,fixZero(aDate1[1]),fixZero(aDate1[2])];
    while(aTmp.join('-') <= sDate2){
        y++;
        aTmp[0]++;
    }*/
    y = aDate2[0] - aDate1[0];
    if (sDate2.replace(aDate2[0], '') < sDate1.replace(aDate1[0], '')) {
        y = y - 1;
    }
    //计算月份
    aTmp = [aDate1[0] + y, aDate1[1], fixZero(aDate1[2])];
    while (true) {
        if (aTmp[1] == 12) {
            aTmp[0]++;
            aTmp[1] = 1;
        } else {
            aTmp[1]++;
        }
        if (([aTmp[0], fixZero(aTmp[1]), aTmp[2]]).join('-') <= sDate2) {
            m++;
        } else {
            break;
        }
    }
    //计算天数
    aTmp = [aDate1[0] + y, aDate1[1] + m, aDate1[2]];
    if (aTmp[1] > 12) {
        aTmp[0]++;
        aTmp[1] -= 12;
    }
    while (true) {
        if (aTmp[2] == getMonthDays(aTmp[0], aTmp[1])) {
            aTmp[1]++;
            aTmp[2] = 1;
        } else {
            aTmp[2]++;
        }
        sTmp = ([aTmp[0], fixZero(aTmp[1]), fixZero(aTmp[2])]).join('-');
        if (sTmp <= sDate2) {
            d++;
        } else {
            break;
        }
    }
    return { y: y, m: m, d: d };
};


//参数：startDate–开始日期;endDate–结束日期
//方法：分别比较日期、月份、年份的差额，根据差额进行进位，借位的计算
function DateDiff(startDate, endDate) {
    var sDate = new Date(Date.parse(startDate.replace(/-/g, '/'))); // 转化成日期对象
    var eDate = new Date(Date.parse(endDate.replace(/-/g, '/')));

    //获得各自的年、月、日
    var sY = sDate.getFullYear();
    var sM = sDate.getMonth() + 1;
    var sD = sDate.getDate();
    var eY = eDate.getFullYear();
    var eM = eDate.getMonth() + 1;
    var eD = eDate.getDate();

    //var flagD = 0;   //日期标记：
    var flagM = 0;    //月份进/减位标记
    var flagY = 0;    //年份进/减位标记
    var months = 0;   //相隔约数，返回值

    var d = eD - sD;  //日期相差天数
    if (d > 0 && d >= 1)  //如果为正，且大于15天，月份进一
    {
        flagM = 1;
    }
    if (d < 0 && 30 + d < 1)  //如果为负，且相隔天数<15，月份减一
    {
        flagM = -1;
    }

    var m = eM + flagM - sM;   //相隔月数 = 结束月份 + 月份进/减位标记 – 开始月份
    if (m < 0)                    //如果小于0，年数减一，月数为12减去相隔月数
    {
        flagY = -1;
        m = 12 + m
    }

    var y = eY + flagY - sY  //相隔年数 = 结束年份 + 年份进/减位标记 – 开始年份

    //if (y >= 0)                 //如果大于等于0，则返回值为年份数*12 + 月份数，否则返回0
    //    months = y * 12 + m

    //document.getElementById(“txtMonths”).value = months;
    return y + "," + m;
}



//hurm 20251009 
//获取有害要素弹窗列表数据
//searchStr 检索条件（名称）
//YHYSBHArry 有害要素编号数组 已选的有害要素编号集合
//“有害因素”不可编辑部分【弹窗中这些有害因素不能选择】 读取的是 TJ_ZYB_RYXX.DHQK（如果TJ_ZYB_RYXX为空，读取TJ_DWTJYDDJB.YHYS）
function GetHZYSList(searchStr, HZYSBHArry) {
    $.ajax({
        type: "post",
        url: "InformationAudit.ashx",
        data: {
            "dataType": "GetGZRY_HZYSList",
            "TJBH": g_tjbh,
            "TJCS": g_tjcs,
            "searchStr": searchStr
        },
        dataType: "json",
        async: false,
        success: function (data) {
            if (data['RetCode'] == "1") {
                var list = data['RetData'];
                $("#HZYSModalTable table").html('');
                $("#HZYSModal .HZYSSearchStr").attr("SearchType", "HZYS");
                $("#HZYSModal .HZYSSearchStr").attr("_tjbh", g_tjbh);
                $("#HZYSModal .HZYSSearchStr").attr("_tjcs", g_tjcs);

                ////将当前已勾选的添加到检索框自定义属性
                //if (AllSelectedHZYSArry.length > 0) {
                //    var yhysSelected = "";
                //    $(AllSelectedHZYSArry).each(function (i, v) {
                //        yhysSelected += v.BH + "#";
                //    });
                //    if (yhysSelected != "") {
                //        yhysSelected = yhysSelected.substring(0, yhysSelected.length - 1);
                //    }
                //    $("#HZYSModal .HZYSSearchStr").attr("data-id", yhysSelected);
                //}
                var _html = '';
                if (list != null && list.length > 0) {
                    for (var i = 0; i < list.length; i++) {

                        var checkedFlag = 0;//选中状态 1选中
                        if (HZYSBHArry != null && HZYSBHArry.length > 0) {
                            for (var j = 0; j < HZYSBHArry.length; j++) {
                                if (HZYSBHArry[j].BH == list[i].GKHM) { checkedFlag = 1 }
                            }
                        }
                        if (checkedFlag == 1) {
                            _html += '<tr UpdateFlag="1" class="trActive" >';
                        } else {
                            _html += '<tr UpdateFlag="1"  >';
                        }
                        _html += '<td class="wid10">';

                        if (checkedFlag == 1) {
                            _html += '<label><span class="lcCheckBoxTrue" name="checkbox" UpdateFlag="1" data-id="' + list[i].GKHM + '" data-text="' + list[i].XM + '"></span></label>';
                        } else {
                            _html += '<label><span class="lcCheckBoxFalse" name="checkbox" UpdateFlag="1" data-id="' + list[i].GKHM + '" data-text="' + list[i].XM + '"></span></label>';
                        }

                        _html += '</td > ';
                        _html += '<td class="text-left" UpdateFlag="1">' + list[i].XM + '</td>';
                        _html += '</tr >';

                    }
                }
                $("#HZYSModalTable table").html(_html);
            }
            else {
                showMsgModal(data['RetMsg'], "异常提示");
            }
        },
        error: function (XMLHttpRequest, textStatus, errorThrown) {
            showMsgModal("状态：" + textStatus + "<br/>出错提示：" + errorThrown, "获取汇总医生异常提示");
        }
    });

}


/**
 * 获取职业史车间
 * @param {any} searchStr
 */
function GetZYSCJList(searchStr) {
    $.ajax({
        type: "post",
        url: "InformationAudit.ashx",
        data: {
            "dataType": "GetCJList",
            "searchStr": searchStr
        },
        dataType: "json",
        async: false,
        success: function (data) {
            if (data['RetCode'] == "1") {
                //$("#ZYSCJUL li").each(function (i, v) {
                //    if (i > 0) {
                //        $(this).remove();
                //    }
                //});
                $("#ZYSCJUL").html("")
                var list = data.RetData;
                if (list != null && list.length > 0) {
                    for (var i = 0; i < list.length; i++) {
                        var _html = ' <li><a href="javascript:;" data-id="' + list[i].BH + '">' + list[i].MC + '</a></li>';
                        $("#ZYSCJUL").append(_html);
                    }
                }
            }
            else {
                showMsgModal(data['RetMsg'], "获取职业史车间-异常提示");
            }
        },
        error: function (XMLHttpRequest, textStatus, errorThrown) {
            showMsgModal("状态：" + textStatus + "<br/>出错提示：" + errorThrown, "获取职业史车间-出错提示");
        }
    });
}

/**
 * 获取职业史工种
 * @param {any} searchStr
 */
function GetZYSGZList(searchStr) {
    $.ajax({
        type: "post",
        url: "InformationAudit.ashx",
        data: {
            "dataType": "GetGZList",
            "searchStr": searchStr
        },
        dataType: "json",
        async: false,
        success: function (data) {
            if (data['RetCode'] == "1") {
                //$("#ZYSGZUL li").each(function (i, v) {
                //    if (i > 0) {
                //        $(this).remove();
                //    }
                //});
                $("#ZYSGZUL").html("")
                var list = data.RetData;
                if (list != null && list.length > 0) {
                    for (var i = 0; i < list.length; i++) {
                        var _html = ' <li><a href="javascript:;" data-id="' + list[i].BH + '">' + list[i].MC + '</a></li>';
                        $("#ZYSGZUL").append(_html);
                    }
                }
            }
            else {
                showMsgModal(data['RetMsg'], "获取职业史工种-异常提示");
            }
        },
        error: function (XMLHttpRequest, textStatus, errorThrown) {
            showMsgModal("状态：" + textStatus + "<br/>出错提示：" + errorThrown, "获取职业史工种-出错提示");
        }
    });
}

/**
 * 获取职业史防护措施
 * @param {any} searchStr
 */
function GetZYSFHCSList(searchStr) {
    $.ajax({
        type: "post",
        url: "InformationAudit.ashx",
        data: {
            "dataType": "GetFHCSList",
            "searchStr": searchStr
        },
        dataType: "json",
        async: false,
        success: function (data) {
            if (data['RetCode'] == "1") {
                //$("#ZYSFHCSUL li").each(function (i, v) {
                //    if (i > 0) {
                //        $(this).remove();
                //    }
                //});
                $("#ZYSFHCSUL").html("")
                var list = data.RetData;
                if (list != null && list.length > 0) {
                    for (var i = 0; i < list.length; i++) {
                        var _html = ' <li><a href="javascript:;" data-id="' + list[i].BH + '">' + list[i].MC + '</a></li>';
                        $("#ZYSFHCSUL").append(_html);
                    }

                }
            }
            else {
                showMsgModal(data['RetMsg'], "获取职业史防护措施-异常提示");
            }
        },
        error: function (XMLHttpRequest, textStatus, errorThrown) {
            showMsgModal("状态：" + textStatus + "<br/>出错提示：" + errorThrown, "获取职业史防护措施-出错提示");
        }
    });
}



/**
 * 获取职业史有害因素
 * @param {any} searchStr
 */
function GetZYSYHYSList(searchStr) {
    $.ajax({
        type: "post",
        url: "InformationAudit.ashx",
        data: {
            "dataType": "GetZYSYHYSList",
            "searchStr": searchStr
        },
        dataType: "json",
        async: false,
        success: function (data) {
            if (data['RetCode'] == "1") {
                $("#ZYSYHYSTable table").html("");

                //获取到旧值
                var AllArry = [];
                var YHYSBHStr = $("#SaveZYS").attr("yhysBH");
                var YHYSNameStr = $("#SaveZYS").attr("yhysName");
                YHYSBHStr = YHYSBHStr == null ? "" : YHYSBHStr;
                YHYSBHStr = YHYSBHStr == undefined ? "" : YHYSBHStr;
                YHYSNameStr = YHYSNameStr == null ? "" : YHYSNameStr;
                YHYSNameStr = YHYSNameStr == undefined ? "" : YHYSNameStr;

                if (YHYSBHStr != "" && YHYSBHStr != "") {
                    var yhysBHArry = YHYSBHStr.split(',');
                    var yhysNameArry = YHYSNameStr.split('#');

                    for (var i = 0; i < yhysBHArry.length; i++) {
                        if (yhysBHArry[i] != "" && yhysBHArry[i] != undefined && yhysNameArry[i] != "" && yhysNameArry[i] != undefined) {
                            AllArry.push({ BH: yhysBHArry[i], Name: yhysNameArry[i] });
                        }
                    }
                }
                var _html = '';
                var list = data.RetData;
                if (list != null && list.length > 0) {
                    for (var i = 0; i < list.length; i++) {
                        var checkFlag = 0;
                        if (AllArry != null && AllArry.length > 0) {
                            for (var j = 0; j < AllArry.length; j++) {
                                if (AllArry[j].BH == list[i].BH && AllArry[j].Name == list[i].MC) {
                                    checkFlag = 1;
                                }
                            }
                        }
                        _html += '<tr>';
                        _html += '<td class="wid10">';
                        if (checkFlag == 1) {
                            _html += '<label><span class="lcCheckBoxTrue" name="checkbox" data-id="' + list[i].BH + '" data-name="' + list[i].MC + '" ></span></label>';
                        } else {
                            _html += '<label><span class="lcCheckBoxFalse" name="checkbox" data-id="' + list[i].BH + '" data-name="' + list[i].MC + '" ></span></label>';
                        }
                        _html += '</td>';
                        _html += '<td class="text-left">' + list[i].MC + '</td>';
                        _html += '</tr>';
                    }
                }
                $("#ZYSYHYSTable table").html(_html);
            }
            else {
                showMsgModal(data['RetMsg'], "获取职业史有害因素-异常提示");
            }
        },
        error: function (XMLHttpRequest, textStatus, errorThrown) {
            showMsgModal("状态：" + textStatus + "<br/>出错提示：" + errorThrown, "获取职业史有害因素-出错提示");
        }
    });
}


/**加载症状相关数据(列表、描述、检查医生、检查时间) */
function LoadZZData() {
    if (g_tjbh == "" && g_tjcs == "") {
        return false;
    }
    //当前登录用户 
    $.ajax({
        type: "post",
        url: "InformationAudit.ashx",
        data: {
            "dataType": "GetZYJKDAPJZZInfoModel",
            "TJBH": g_tjbh,
            "TJCS": g_tjcs,
            "UserID": g_currUserID
        },
        dataType: "json",
        async: false,
        success: function (data) {
            if (data.RetCode == "1") {
                if (data.RetData != null) {
                    var zzModel = data.RetData;
                    g_zzUpateFlag = "0";
                    $("#tableContentZZ").html("");
                    if (zzModel != "" && zzModel != null) {
                        //检查医生
                        var JCYSID = zzModel.JCYSID;
                        var JCYSName = zzModel.JCYSName;
                        $("#JCYSText").attr("data-id", JCYSID);
                        $("#JCYSText").text(JCYSName);
                        $("#JCYSText").attr("data-old", JCYSID);
                        //检查日期
                        var JCRQ = zzModel.JCRQ;
                        JCRQ = JCRQ == null ? "" : JCRQ;
                        $("#JCRQ").val(JCRQ);
                        $("#JCRQ").attr("data-old", JCRQ);
                        //症状描述
                        var ZZDesc = zzModel.ZZDesc;
                        $("#ZZDesc").val(ZZDesc);
                        $("#ZZDesc2").val(ZZDesc);
                        $("#ZZDesc").siblings("div").find("span").text(ZZDesc.split("").length)

                        //症状列表数据 
                        var html = '';
                        var ZZList = zzModel.ZZList;
                        if (ZZList != null && ZZList.length > 0) {
                            var len = ZZList.length;
                            for (var i = 1; i <= len; i++) {
                                if (i % 3 == 0) {
                                    //每一行最后一个
                                    html += AppendZZTableHtml(ZZList, i) + "</tr>";
                                } else {
                                    if (i % 3 == 1) {
                                        if (i == len) {
                                            //所有数据最后一个
                                            html += AppendZZTableHtml(ZZList, i) + "</tr>";
                                        } else {
                                            //每一行第一个
                                            html += "<tr>" + AppendZZTableHtml(ZZList, i);
                                        }
                                    } else {
                                        if (i == len) {
                                            //所有数据最后一个
                                            html += AppendZZTableHtml(ZZList, i) + "</tr>";
                                        } else {
                                            //每一行第二个
                                            html += AppendZZTableHtml(ZZList, i);
                                        }
                                    }
                                }
                            }
                        }
                        $("#tableContentZZ").html(html);


                        g_zzUpateFlag = "0";
                    }
                }
            }
        },
        error: function (XMLHttpRequest, textStatus, errorThrown) {
            showMsgModal("状态：" + textStatus + "<br/>出错提示：" + errorThrown, "获取症状相关数据异常提示");
        }
    });
}

/**
 * 拼接症状列表的表格html
 * @param {any} ZZList
 * @param {any} index
 */
function AppendZZTableHtml(ZZList, index) {
    var nowIndex = parseInt(index) - 1;
    var html = '';
    var ZZModel = ZZList[nowIndex];
    if (ZZModel != null) {
        html += '<td style="width: 3%">' + index + '</td>';
        if (ZZModel.LightShow == true) {
            html += '<td style="width: 12%" class="text-left LightShowBg">' + ZZModel.SymptomsName + '</td>';
        } else {
            html += '<td style="width: 12%" class="text-left">' + ZZModel.SymptomsName + '</td>';
        }
        html += '<td style="width:8%" class="text-left DongZZSelect" data-id="' + ZZModel.SymptomsID + '">';
        html += '<div style="width:15%;float:left"><img src="Image/prev_s.png" class="prev fRig setL imgMaddle" /></div>';
        html += '<div style="width:70%;float:left;text-align:center" class="degree" oldVal="' + ZZModel.SeverityOfSymptoms + '" >' + ZZModel.SeverityOfSymptoms + '</div>';
        html += '<div style="width:15%;float:left"><img src="Image/next_s.png" class="next fRig setL imgMaddle" /></div>';
        html += '</td>';
        html += '<td style="width:10%"><input type="text" name="name" value="' + ZZModel.AppearDate + '"  readonly="true" class="bsSortInput AppearDate" /></td>';
    }
    return html;
}



/**
 * 生成单个项目的“症状描述”
 * @param {any} ZZDegree 程度 无"-" 偶有以"±",较轻以"+",明显以"++",严重以"+++"表示.
 * @param {any} XMName 项目名称
 * @param {any} AppearDate 出现时间
 */
function MakeDescText(ZZDegree, XMName, AppearDate) {
    var _html = '';
    if (ZZDegree != "-") {
        if (ZZDegree != undefined && XMName != undefined && AppearDate != undefined) {
            if (AppearDate != null && AppearDate != "") {
                _html += "自" + AppearDate.split('-')[0] + "年" + AppearDate.split('-')[1] + "月" + AppearDate.split('-')[2] + "日起";
            }
            _html += "存在";
            switch (ZZDegree) {
                case "±":
                    _html += "偶有";
                    break;
                case "+":
                    _html += "较轻";
                    break;
                case "++":
                    _html += "明显";
                    break;
                case "+++":
                    _html += "严重";
                    break;
            }
            _html += "的" + XMName + "症状";
        }
    }
    if (_html != "") {
        _html += "\r\n";
    }
    return _html;
}

/**
 * 转换为长时间（年月日 时分秒）
 * @param {any} objDate
 */
function ConvertLongDate(objDate) {
    //var arrays = new Array();
    //var arrays2 = new Array();
    //arrays = objDate.splite("T");
    //arrays2 = arrays[0].splite("-");
    //return arrays2[0] + "-" + arrays2[1] + "-" + arrays2[2] + " " + arrays[1];
    var myDate = new Date(objDate);
    var nowYear = myDate.getFullYear();
    var strYear = nowYear.toString();
    var nowMonth = myDate.getMonth() + 1;
    var strMonth = nowMonth.toString();
    if (strMonth.length == 1) {
        strMonth = "0" + strMonth;
    }
    var nowDay = myDate.getDate();
    var strDay = nowDay.toString();
    if (strDay.length == 1) {
        strDay = "0" + strDay;
    }
    var nowHour = myDate.getHours();
    var strHour = nowHour.toString();
    if (strHour.length == 1) {
        strHour = "0" + strHour;
    }
    var nowMinutes = myDate.getMinutes();
    var strMinutes = nowMinutes.toString();
    if (strMinutes.length == 1) {
        strMinutes = "0" + strMinutes;
    }
    var nowSeconds = myDate.getSeconds();
    var strSeconds = nowSeconds.toString();
    if (strSeconds.length == 1) {
        strSeconds = "0" + strSeconds;
    }

    var myTime = strYear + "-" + strMonth + "-" + strDay + " " + strHour + ":" + strMinutes + ":" + strSeconds;
    return myTime;
}

function getNowFormatDate() {
    var date = new Date();
    var seperator1 = "-";
    var seperator2 = ":";
    var month = date.getMonth() + 1;
    var strDate = date.getDate();
    var strHours = date.getHours();
    var strMinutes = date.getUTCMinutes();
    var strSeconds = date.getSeconds();

    if (month >= 1 && month <= 9) {
        month = "0" + month;
    }
    if (strDate >= 0 && strDate <= 9) {
        strDate = "0" + strDate;
    }
    if (strHours >= 0 && strHours <= 9) {
        strHours = "0" + strHours;
    }
    if (strMinutes >= 0 && strMinutes <= 9) {
        strMinutes = "0" + strMinutes;
    }
    if (strSeconds >= 0 && strSeconds <= 9) {
        strSeconds = "0" + strSeconds;
    }
    var currentdate = date.getFullYear() + seperator1 + month + seperator1 + strDate +
        " " + strHours + seperator2 + strMinutes + seperator2 + strSeconds;
    return currentdate;
}


/**
 * 转换为短时间（年月日）
 * @param {any} objDate
 */
function ConvertShortDate(objDate) {
    var arrays = new Array();
    var arrays2 = new Array();
    arrays = objDate.split("T");
    arrays2 = arrays[0].split("-");
    return arrays2[0] + "-" + arrays2[1] + "-" + arrays2[2];
}



/**选择结论弹窗 中间li绑定 单击和双击事件 */
function CenterLiBindClickEvent() {
    var timer = null;
    //选择结论中间li单击(选中或取消选中)
    $(document).on("click", ".ulClickResultCenter li", function () {
        var obj = $(this);
        //clearTimeout(timer);
        // timer = setTimeout(function () {
        if (!obj.hasClass("lihover")) {
            obj.addClass('lihover');
        } else {
            obj.removeClass('lihover');
        }
        // }, 10);
    })


    //选择结论中间li双击（移动到右侧）
    $(document).on("dblclick", ".ulClickResultCenter li", function () {
        var obj = $(this);
        var dataId = obj.attr("data-id");
        var dataName = obj.find("span").text();
        var TypeOfDisease = obj.attr("data-TypeOfDisease");//1职业禁忌症 2疑似职业病 3复查 4其他疾病或异常 5未见异常
        clearTimeout(timer);
        $(this).remove();
        if (TypeOfDisease == "1" || TypeOfDisease == "2") {
            //移除 “复查”、“其它疾病或异常”、“未见异常”
            $(".ulClickResultRight li").each(function () {
                var objR = $(this);
                var _TypeOfDisease = objR.attr("data-TypeOfDisease");
                if (_TypeOfDisease == "3" || _TypeOfDisease == "4" || _TypeOfDisease == "5") {
                    objR.remove();
                }
            });

            var IsHaveFlag = 0;
            $(".ulClickResultRight li").each(function () {
                var _dataId = $(this).attr("data-id");
                var _dataName = $(this).find("span.MBJBName").text();
                var _TypeOfDisease = $(this).attr("data-TypeOfDisease");
                if (_dataId == dataId && _dataName == dataName && _TypeOfDisease == TypeOfDisease) {
                    IsHaveFlag = 1;
                }
            });
            if (IsHaveFlag == 0) {
                var _html = '';
                if (TypeOfDisease == "1") {
                    _html = '<li data-id="' + dataId + '"  data-TypeOfDisease="' + TypeOfDisease + '" ><span>' + '职业禁忌证>  <span class="MBJBName">' + dataName + '</span></span></li>';
                } else if (TypeOfDisease == "2") {
                    _html = '<li data-id="' + dataId + '"  data-TypeOfDisease="' + TypeOfDisease + '" ><span>' + '疑似职业病> </span><span class="MBJBName">' + dataName + '</span></li>';
                } else {
                    _html = '<li data-id="' + dataId + '"  data-TypeOfDisease="' + TypeOfDisease + '" ><span class="MBJBName">' + dataName + '</span></li>';
                }

                $(".ulClickResultRight").append(_html);
            }
        } else if (TypeOfDisease == "3") {
            $(".ulClickResultRight").html("");
            var _html = '<li data-id="3" data-TypeOfDisease="3"><span class="MBJBName">复查</span></li>';
            $(".ulClickResultRight").append(_html);
        } else if (TypeOfDisease == "4") {
            $(".ulClickResultRight").html("");
            var _html = '<li data-id="4" data-TypeOfDisease="4"><span class="MBJBName">其它疾病或异常</span></li>';
            $(".ulClickResultRight").append(_html);
        } else if (TypeOfDisease == "5") {
            $(".ulClickResultRight").html("");
            var _html = '<li data-id="5" data-TypeOfDisease="5"><span class="MBJBName">未见异常</span></li>';
            $(".ulClickResultRight").append(_html);
        }
    })

}

/**选择结论弹窗 右侧li绑定 单击和双击事件 */

//选择结论右侧li单击(选中或取消选中)
$(document).on("click", ".ulClickResultRight li", function () {
    var obj = $(this);
    if (!obj.hasClass("lihover")) {
        obj.addClass('lihover');
    } else {
        obj.removeClass('lihover');
    }
});

function RightLiBindClickEvent() {
    var timer1 = null;

    //选择结论右侧li单击(选中或取消选中)  wml 注销,移到上面去 2021-10-20 
    //$(document).on("click", ".ulClickResultRight li", function () {

    //    var obj = $(this);
    //    clearTimeout(timer1);
    //    timer1 = setTimeout(function () {
    //        if (!obj.hasClass("lihover")) {
    //            obj.addClass('lihover');
    //        } else {
    //            obj.removeClass('lihover');
    //        }
    //    }, 300);
    //});

    //选择结论右侧li双击（移动到右侧） 
    $(document).on("dblclick", ".ulClickResultRight li", function () {
        var obj = $(this);
        var dataId = obj.attr("data-id");
        var dataName = obj.find("span.MBJBName").text();
        var TypeOfDisease = obj.attr("data-TypeOfDisease");
        clearTimeout(timer1);
        $(this).remove();
        var IsHaveFlag = 0;
        $(".ulClickResultCenter li").each(function () {
            var _dataId = $(this).attr("data-id");
            var _dataName = $(this).find("span").text();
            var _TypeOfDisease = $(this).attr("data-TypeOfDisease");
            if (_dataId == dataId && _dataName == dataName && _TypeOfDisease == TypeOfDisease) {
                IsHaveFlag = 1;
            }
        });
        if (IsHaveFlag == 0) {
            var _html = '<li data-id="' + dataId + '" data-TypeOfDisease="' + TypeOfDisease + '" ><span>' + dataName + '</span></li>';
            $(".ulClickResultCenter").append(_html);
        }
    })
}


/**
 * 获取目标疾病
 * @param {any} YHYSBHStr 有害因素编号 多个逗号分隔
 * @param {any} type 2疑似职业病  1职业禁忌证
 * @param {any} search 检索条件 目标疾病名称
 */
function GetMBJBList(YHYSBHStr, type, search) {
    var listResult = [];
    $.ajax({
        type: "post",
        url: "InformationAudit.ashx",
        data: {
            "dataType": "GetMBJBListByType",
            "TypeOfDisease": type,
            "search": search,
            "YHYSBHStr": YHYSBHStr
        },
        dataType: "json",
        async: false,
        success: function (data) {
            if (data['RetCode'] == "1") {
                var list = data.RetData;
                listResult = list;
            }
            else {
                showMsgModal(data['RetMsg'], "职业健康档案评价-获取目标疾病-异常提示");
            }
        },
        error: function (XMLHttpRequest, textStatus, errorThrown) {
            showMsgModal("状态：" + textStatus + "<br/>出错提示：" + errorThrown, "职业健康档案评价-获取目标疾病-出错提示");
        }
    });
    return listResult;
}

/**
 * 检索目标疾病(选择结论弹窗 第二个栏目检索框-检索事件)
 * @param {any} obj
 */
function searchmbjb(obj) {
    var search = $(obj).val();
    var typeId = $("#xzjlBox .Search").attr("typeId");
    if (typeId == "" | typeId == undefined) {
        typeId = 0;
    }
    var YHYSBHStr = $(obj).attr("yhys-id");
    if (typeId == 1 | typeId == 2) {
        var listresult = GetMBJBList(YHYSBHStr, typeId, search);
        var _html = GetMBJBHtml(typeId, listresult);
        $("#xzjlBox  .ulClickResultCenter").html(_html);
    }
}

/**
 * 获取目标疾病布局
 * @param {any} type 2疑似职业病  1职业禁忌证
 * @param {any} listResult
 */
function GetMBJBHtml(type, listResult) {
    var _html = '';
    if (listResult != null && listResult.length > 0) {
        for (var i = 0; i < listResult.length; i++) {

            var IsHave = 0;
            $(".ulClickResultRight li").each(function () {
                var dataId = $(this).attr("data-id");
                var dataTypeOfDisease = $(this).attr("data-TypeOfDisease");
                if (listResult[i].ID == dataId && listResult[i].TypeOfDisease == dataTypeOfDisease) {
                    IsHave = 1;
                }
            });
            if (IsHave == 0) {
                _html += '<li type-id="' + type + '" data-id="' + listResult[i].ID + '" data-TypeOfDisease="' + listResult[i].TypeOfDisease + '" ><span>' + listResult[i].DiseaseName + '</span></li>';
            }
        }
    }
    return _html;
}

//隐藏人员列表
function hidePersonList(dom) {
    $(".indexModalBox").addClass("hide");
}

//人员列表查询按钮
function SearchPersonList() {
    LoadDataByPage(1);
}

/**
     * 人员信息列表 分页
     * @param {any} pageIndex 当前页 
     */
function LoadDataByPage(pageIndex) {
    /**体检时间-开始 */
    var TJRQBegin = $("#TJRQBegin").val();
    /**体检时间-结束 */
    var TJRQEnd = $("#TJRQEnd").val();
    /**姓名 */
    var XM = $("#SearchXM").val();
    /**单位编号 */
    var DWBH = $("#DWBH").attr("data-id");
    /**状态 0未检 2在检  3待评价  1已评价 */
    var SUMOVER = $("#SUMOVER").attr("data-id");

    var json = {
        PageIndex: pageIndex,
        PageSise: g_pageSize,
        TJRQBegin: TJRQBegin,
        TJRQEnd: TJRQEnd,
        XM: XM,
        DWBH: DWBH,
        SUMOVER: SUMOVER
    };
    var search = JSON.stringify(json);
    $("#personListTable").html("");
    $.ajax({
        url: "InformationAudit.ashx",
        dataType: "json",
        type: "post",
        data: {
            "dataType": "GetZYBRYXXListByPage",
            "search": search
        },
        success: function (data) {
            if (data != null) {
                if (data.RetCode == 1) {
                    var TotalCount = data.TotalCount;//总行数
                    var TotalPage = data.TotalPage;//总页数 
                    var list = data.RetData;
                    var listHtml = '';
                    if (list != null && list.length > 0) {
                        for (var i = 0; i < list.length; i++) {
                            //加载列表第一条数据的基本信息
                            //if (i == 0) {
                            //    g_tjbh = list[i].TJBH;
                            //    g_tjcs = list[i].TJCS;
                            //    CheckIsNeedUpdate_ZDJY_ZS(g_tjbh);
                            //}
                            var statusClass = "";
                            switch (list[i].SUMOVER) {//0未检  2在检  3待评价  1已评价
                                case 0:
                                    statusClass = "WJ";
                                    break;
                                case 2:
                                    statusClass = "ZJ";
                                    break;
                                case 3:
                                    statusClass = "DPJ";
                                    break;
                                case 1:
                                    statusClass = "YPJ";
                                    break;
                            }
                            if (i % 2 == 0) {
                                listHtml += '<tr ondblclick=\"LoadUserInfo(\'' + list[i].TJBH + '\',\'' + list[i].TJCS + '\')\" class="' + statusClass + '"  TJBH="' + list[i].TJBH + '"  TJCS="' + list[i].TJCS + '" >';
                            } else {
                                listHtml += '<tr ondblclick=\"LoadUserInfo(\'' + list[i].TJBH + '\',\'' + list[i].TJCS + '\')\" class="' + statusClass + '"  TJBH="' + list[i].TJBH + '"  TJCS="' + list[i].TJCS + '" >';
                            }

                            listHtml += '<td class="oneTd"><div class="oneTd">' + list[i].RowNum + '</div></td>';
                            listHtml += '<td class="twoTd"><div class="twoTd">' + list[i].DJLSH + '</div></td>';
                            listHtml += '<td class="threeTd"><div class="threeTd text-left">' + list[i].XM + '</div></td>';
                            listHtml += '<td class="fourTd"><div class="fourTd text-left">' + list[i].XB + '</div></td>';
                            listHtml += '<td class="fiveTd"><div class="fiveTd">' + list[i].TJCS + '</div></td>';
                            listHtml += '<td class="sixTd"><div class="sixTd">' + list[i].TJBH + '</div></td>';
                            listHtml += '<td class="dwTd"><div class="dwTd text-left" title="' + list[i].DWMC + '">' + list[i].DWMC + '</div></td>';
                            listHtml += '</tr>';
                        }
                    }
                    $("#personListTable").html(listHtml);
                    LoadPageHtml(pageIndex, TotalPage, TotalCount);
                } else {
                    showMsgModal(data.RetMsg);
                }
            }
        }
    });
}

/**
 * 加载分页布局
 * @param {any} pageIndex 当前页
 * @param {any} totalPage 总页数
 * @param {any} totalCount 总行数
 */
function LoadPageHtml(pageIndex, totalPage, totalCount) {
    //【1891】202304 CJS 补充转化语句
    pageIndex = parseInt(pageIndex);
    totalPage = parseInt(totalPage);
    totalCount = parseInt(totalCount);

    var pageUi = "";
    $("#PageNum").html("");
    if (totalCount == 0 | totalPage == 0) {
        $("#PageNum").html("");
        $(".pageFileBox").addClass("hide");
        return false;
    }
    $("#reportCount").html(totalCount + "条");
    $("#reportCount").attr("total", totalCount);
    $("#PageIndexDiv").attr("data-allpage", totalPage);
    $(".pageFileBox").removeClass("hide");
    var i = 1;
    i = parseInt(i);
    if (totalPage <= 5) {//总页数小于五页，则加载所有页 
        for (i; i <= totalPage; i++) {
            if (i == pageIndex) {
                pageUi += '<span class="active" data-index="' + i + '">' + i + '</span>';
            } else {
                pageUi += '<span class="" data-index="' + i + '">' + i + '</span>';
            }
        };
        $("#PageNum").html(pageUi);
        return false;
    } else if (totalPage > 5) {//总页数大于五页，则加载五页
        if (pageIndex < 5) {//当前页小于5，加载1-5页
            for (i; i <= 5; i++) {
                if (i == pageIndex) {
                    pageUi += '<span class="active" data-index="' + i + '">' + i + '</span>';
                } else {
                    pageUi += '<span class="" data-index="' + i + '">' + i + '</span>';
                }
            };
            if (pageIndex <= totalPage - 2) {//最后一页追加“...”代表省略的页
                pageUi += '<i style="border-color:#fff;" class="noPage">..</i>';
            }
            pageUi += '<span class="" data-index="' + totalPage + '">' + totalPage + '</span>';
            $("#PageNum").html(pageUi);
            return false;
        } else if (pageIndex >= 5) {//当前页大于5页 
            for (i; i <= 2; i++) {//1,2页码始终显示
                pageUi += '<span data-index="' + i + '">' + i + '</span>';
            }
            pageUi += '<i style="border-color:#fff;" class="noPage">..</i>';//2页码后面用...代替部分未显示的页码
            if (pageIndex + 1 == totalPage) {//当前页+1等于总页码(倒数第二页) 
                for (i = pageIndex - 3; i <= totalPage; i++) {//“...”后面跟三个页码当前页居中显示
                    if (i == pageIndex) {
                        pageUi += '<span class="active" data-index="' + i + '">' + i + '</span>';
                    } else {
                        pageUi += '<span data-index="' + i + '">' + i + '</span>';
                    }
                }
            } else if (pageIndex == totalPage) {//当前页数等于总页数则是最后一页页码显示在最后  
                for (i = pageIndex - 4; i <= totalPage; i++) {//...后面跟三个页码当前页居中显示
                    if (i == pageIndex) {
                        pageUi += '<span class="active" data-index="' + i + '">' + i + '</span>';
                    } else {
                        pageUi += '<span data-index="' + i + '">' + i + '</span>';
                    }
                }
            } else {//当前页小于总页数，则最后一页后面跟... 
                //4个一组
                if (pageIndex <= totalPage - 4) {
                    for (var i = pageIndex - 1; i <= (pageIndex + 3); i++) {
                        if (i == pageIndex) {
                            pageUi += '<span class="active" data-index="' + i + '">' + i + '</span>';
                        }
                        else {
                            pageUi += '<span data-index="' + i + '">' + i + '</span>';
                        }
                    }
                    if (pageIndex != totalPage - 4) {
                        if (pageIndex + 3 <= totalPage - 1) {
                            pageUi += '<i style="border-color:#fff;" class="noPage">..</i>';
                        }
                    }
                } else {
                    for (var i = (totalPage - 4); i < totalPage; i++) {
                        if (i == pageIndex) {
                            pageUi += '<span class="active" data-index="' + i + '">' + i + '</span>';
                        }
                        else {
                            pageUi += '<span data-index="' + i + '">' + i + '</span>';
                        }
                    }
                }
                //最后一页
                pageUi += '<span data-index="' + totalPage + '">' + totalPage + '</span>';
            }
            $("#PageNum").html(pageUi);
            return false;
        }
    }
}

/**
* 上一页、下一页
* @param {any} pageNum
*/
function prevPage(pageNum) {
    g_curPage = pageNum;
    LoadDataByPage(g_curPage);
}

/**
 * 点击当前页
 * @param {any} pageNum
 */
function pageClick(pageNum) {
    g_curPage = pageNum;
    LoadDataByPage(g_curPage);
}

/**
 * 改变分页大小
 * @param {any} size
 */
function ChangePageSize(size) {
    if (size == 0) {
        size = $("#reportCount").attr("total");
    }
    g_pageSize = size;
    g_curPage = 1;
    LoadDataByPage(g_curPage);
}



/**生成新的诊断建议数据 */
function MakeNewZDJY() {
    if (g_tjbh == "" | g_tjcs == "") {
        return false;
    }
    $.ajax({
        type: "post",
        url: "InformationAudit.ashx",
        data: {
            "dataType": "MakeNewZDJY",
            "TJBH": g_tjbh,
            "TJCS": g_tjcs
        },
        dataType: "json",
        async: false,
        success: function (data) {
            if (data['RetCode'] == "1") {
                //lc.layMsg("已重新生成新的诊断建议数据");
                //同步顺序功能

                var zhxmbhList = ""; //组合项目编号
                $("#ZDJYTableContent .zyMainTable tbody tr").each(function () {
                    var zhxmbh = $(this).attr("data-zhxmbh");
                    zhxmbh = zhxmbh.replace(' ', '')
                    if (zhxmbh != "") {
                        zhxmbhList += zhxmbh += ",";
                    }
                });
                if (zhxmbhList != "") {
                    zhxmbhList = zhxmbhList.substring(0, zhxmbhList.length - 1);

                    $.ajax({
                        type: "post",
                        url: "InformationAudit.ashx",
                        data: {
                            "dataType": "TBSX",
                            "tjbh": g_tjbh,
                            "tjcs": g_tjcs,
                            "zhxmlist": zhxmbhList
                        },
                        dataType: "json",
                        async: false,
                        success: function (TBData) {
                            if (TBData['RetCode'] == "1") {
                                UpdateZs(TBData['RetData']);
                            }
                            else {
                                showMsgModal(TBData['RetMsg'], "同步顺序至诊断提示");
                            }
                        },
                        error: function (XMLHttpRequest, textStatus, errorThrown) {
                            showMsgModal("状态：" + textStatus + "<br/>出错提示：" + errorThrown, "同步顺序至诊断提示");
                        }
                    });
                }
            }
            else {
                //异常提示
                showMsgModal(data['RetMsg'], "生成新的诊断建议数据-异常提示");
            }
        },
        error: function (XMLHttpRequest, textStatus, errorThrown) {
            showMsgModal("状态：" + textStatus + "<br/>出错提示：" + errorThrown, "生成新的诊断建议数据-出错提示");
        }
    });
}

/**
 * 获取性别
 * @param {any} XB
 */
function GetSex(XB) {
    var SexVal = "";
    switch (XB) {
        case "0":
            SexVal = "女";
            break;
        case "1":
            SexVal = "男";
            break;
        default:
            SexVal = "不详";
            break;
    }
    return SexVal;
}


/**
 * 体检状态 根据数字状态 获取中文状态
 * @param {any} SUMOVER
 */
function GetTJZT(SUMOVER) {
    var TJZT = "";
    switch (SUMOVER) {
        case "0":
            TJZT = "未检";
            break;
        case "1":
            TJZT = "已评价";
            break;
        case "2":
            TJZT = "在检";
            break;
        case "3":
            TJZT = "待评价";
            break;
    }
    return TJZT;
}


/**
 * 获取下拉框点击弹窗的 列表数据（体检类别、工种、车间）
 * @param {any} SelectedType 类型(TJLB体检类别 GZ工种 CJ车间 JBMC疾病名称 JCYS检查医生[工作人员]、复查建议医生[工作人员])
 * @param {any} SelectedVal 当前执行选中的值
 * @param {any} SearchStr 检索条件（名称）
 */
function GetDropDowmDataList(SelectedType, SelectedVal, SearchStr) {
    if (SelectedType == undefined | SelectedType == null) {
        return false;
    }
    if (SelectedVal == undefined | SelectedVal == null) {
        SelectedVal = "";
    }
    SelectedVal = SelectedVal.replace(/^\s+|\s+$/g, '');//hurm 20251009
    if (SearchStr == undefined | SearchStr == null) {
        SearchStr = "";
    }
    var url = "";
    switch (SelectedType) {
        case "TJLB"://体检类别
            url = "GetTJLBList";
            break;
        case "GZ"://工种
            url = "GetGZList";
            break;
        case "CJ"://车间
            url = "GetCJList";
            break;
        case "JBMC"://疾病名称
            url = "GetJBMCList";
            break;
        case "JCYS"://工作人员（检查医生）
            url = "GetGZRY_YSList";
            break;
        case "PJYS"://评价医生
            url = "GetGZRY_YSList";
            break;
        case "HZYS"://汇总医生//hurm 20250829
            url = "GetGZRY_HZYSList";
            break;
        case "FCYS"://评价医生
            url = "GetGZRY_YSList";
            break;
        case "ZDYJ1"://诊断依据
        case "ZDYJ2":
        case "ZDYJ3":
            url = "GetZYSZDBZList";
            break;
    }
    $(".YFBoxContent .seaS").css("display", "block");
    $.ajax({
        type: "post",
        url: "InformationAudit.ashx",
        data: {
            "dataType": url,
            "searchStr": SearchStr
        },
        dataType: "json",
        async: false,
        success: function (data) {
            $("#SelectModalModalTable tbody").html('');
            if (data['RetCode'] == "1") {
                var list = data['RetData'];
                var _html = '';
                //if (SelectedType == "JCYS" | SelectedType == "PJYS" | SelectedType == "FCYS") {
                //汇总医生//hurm 20250829
                if (SelectedType == "JCYS" | SelectedType == "PJYS" | SelectedType == "HZYS" | SelectedType == "FCYS") {
                    //工作人员-检查医生(评价医生)
                    if (list != null && list.length > 0) {
                        for (var i = 0; i < list.length; i++) {
                            _html += '<tr>';
                            _html += '<td class="wid10">';
                            if (SelectedVal == list[i].GKHM) {
                                //选中
                                _html += '<label><span class="lcRadioTrue" name="checkbox" data-id="' + list[i].GKHM + '" data-text=""></span></label>';
                            } else {
                                _html += '<label><span class="lcRadioFalse" name="checkbox" data-id="' + list[i].GKHM + '" data-text=""></span></label>';
                            }
                            _html += '</td > ';
                            _html += '<td class="text-left">' + list[i].XM + '</td>';
                            _html += '</tr >';
                        }
                    }
                }
                else {
                    if (list != null && list.length > 0) {
                        for (var i = 0; i < list.length; i++) {
                            _html += '<tr>';
                            _html += '<td class="wid10">';
                            if (SelectedVal == list[i].BH) {
                                //选中
                                _html += '<label><span class="lcRadioTrue" name="checkbox" data-id="' + list[i].BH + '" data-text=""></span></label>';
                            } else {
                                _html += '<label><span class="lcRadioFalse" name="checkbox" data-id="' + list[i].BH + '" data-text=""></span></label>';
                            }
                            _html += '</td > ';
                            _html += '<td class="text-left">' + list[i].MC + '</td>';
                            _html += '</tr >';
                        }
                    }
                }

                $("#SelectModalModalTable tbody").html(_html);
            }
            else {
                showMsgModal(data['RetMsg'], "异常提示");
            }
        },
        error: function (XMLHttpRequest, textStatus, errorThrown) {
            showMsgModal("状态：" + textStatus + "<br/>出错提示：" + errorThrown, "获取体检类别提示");
        }
    });
}

/**点击下拉框响应（体检类别、工种、车间、体检类别、疾病名称、评价医生、检查医生、复查建议医生、诊断依据） */
function commenTitleSelect() {
    //点击下拉框 弹窗加载列表数据
    $(".statSelect").each(function () {
        var that = $(this);
        that.click(function () {
            // alert(4);
            var SelectedType = that.attr("id");//绑定id 定位当前点击的下拉框的类型
            //基本信息 GZ CJ JBMC 
            //症状 JCYS
            //职业评价 PJYS
            //复查 FCYS
            //诊断证明书 ZDYJ1 ZDYJ2 ZDYJ3 
            if (g_sumover == "1") {
                //已评价
                return false;
            } else {
                if (g_auditStatus == "0") {
                    //未审核
                    //if (SelectedType == "PJYS" | SelectedType == "FCYS" | SelectedType == "ZDYJ1" | SelectedType == "ZDYJ2" | SelectedType == "ZDYJ3") {
                    //汇总医生//hurm 20250829
                    if (SelectedType == "PJYS" | SelectedType == "HZYS" | SelectedType == "FCYS" | SelectedType == "ZDYJ1" | SelectedType == "ZDYJ2" | SelectedType == "ZDYJ3") {
                        return false;
                    }
                } else {
                    //已审核
                    if (SelectedType == "GZ" | SelectedType == "CJ" | SelectedType == "JBMC" | SelectedType == "JCYS") {
                        return false;
                    }
                }
            }

            //清空检索框的值
            $("#SelectModal .SearchStr").val("");
            var SelectedVal = "";//已选的值，之前读取绑定的值
            var SelectedType = that.attr("id");//绑定id 定位当前点击的下拉框的类型
            switch (SelectedType) {
                case "TJLB"://体检类别
                    $("#SelectModal .touB").text("体检类别") //表格标题
                    SelectedVal = $("#TJLBText").attr("data-id");
                    break;
                case "GZ"://工种
                    $("#SelectModal .touB").text("工种") //表格标题
                    SelectedVal = $("#GZText").attr("data-id");
                    break;
                case "CJ"://车间
                    $("#SelectModal .touB").text("车间") //表格标题
                    SelectedVal = $("#CJText").attr("data-id");
                    break;
                case "JBMC"://疾病名称（职业史病名）
                    $("#SelectModal .touB").text("疾病名称") //表格标题
                    SelectedVal = $("#JBMCText").attr("data-id");
                    break;
                case "JCYS"://工作人员医生
                    $("#SelectModal .touB").text("检查医生") //表格标题
                    SelectedVal = $("#JCYSText").attr("data-id");
                    break;
                case "PJYS"://评价医生（工作人员医生）
                    $("#SelectModal .touB").text("评价医生") //表格标题
                    SelectedVal = $("#PJYSText").attr("data-id");
                    break;
                case "HZYS"://汇总医生//hurm 20250829
                    $("#SelectModal .touB").text("汇总医生") //表格标题
                    SelectedVal = $("#HZYSText").attr("data-id");
                    break;
                case "FCYS"://复查建议医生（工作人员医生）
                    $("#SelectModal .touB").text("复查建议医生") //表格标题
                    SelectedVal = $("#FCYSText").attr("data-id");
                    break;
                case "ZDYJ1"://诊断依据
                    $("#SelectModal .touB").text("诊断依据") //表格标题
                    $("#SelectModal .touB").attr("zdyjType", 1);
                    SelectedVal = $("#ZDYJ1Text").attr("data-id");
                    break;
                case "ZDYJ2"://诊断依据
                    $("#SelectModal .touB").text("诊断依据") //表格标题
                    $("#SelectModal .touB").attr("zdyjType", 2);
                    SelectedVal = $("#ZDYJ2Text").attr("data-id");
                    break;
                case "ZDYJ3"://诊断依据
                    $("#SelectModal .touB").text("诊断依据") //表格标题
                    $("#SelectModal .touB").attr("zdyjType", 3);
                    SelectedVal = $("#ZDYJ3Text").attr("data-id");
                    break;
            }
            //hurm 20251009
            if (SelectedType == "HZYS") {
                $(".HZYSSearchStr").val("");
                $("#HZYSModal .ZYHZYS").text("添加汇总医生");

                //获取到已选的有害因素（所有的 可以编辑和不可以编辑的）
                //var HZYSBHStr = "";//有害因素编号 多个#分隔
                //var HZYSNameStr = "";//有害因素名称 多个#分隔
                //var HZYSUpdateFlagStr = "";//有害因素能否删除标识（0不能删除 1可以删除） 多个#分隔

                var HZYSBHStr = $("#HZYSText").attr("data-id");
                var HZYSNameStr = $("#HZYSText").text();
                //HZYSUpdateFlagStr = $("#AddHZYS").attr("yhysupdateflag");

                // 将逗号分隔的字符串解析为数组
                var HZYSBHArray = HZYSBHStr ? HZYSBHStr.split(',') : [];
                var HZYSNameArray = HZYSNameStr ? HZYSNameStr.split(',') : [];
                var HZYSArry = [];
                for (var i = 0; i < HZYSBHArray.length; i++) {
                    if (HZYSBHArray[i] != "" && HZYSNameArray[i] != "") {
                        HZYSArry.push({ BH: HZYSBHArray[i], Name: HZYSNameArray[i], UpdateFlag: 1 });
                    }
                }
                GetHZYSList("", HZYSArry);//加载有害要素列表数据

                setTableBg();
                lc.openModal('#HZYSModal');
                return;
            }

            //获取数据
            GetDropDowmDataList(SelectedType, SelectedVal, '');

            //当前需要选中值 赋值到输入框
            $("#SelectModal .SearchStr").attr("data-id", SelectedVal);
            $("#SelectModal .SearchStr").attr("SearchType", 'ZYJKDA_SH_' + SelectedType);

            //判断选中高亮
            $("#SelectModalModalTable").find("table").find("tbody").find(".lcRadioTrue").parent().parent().parent().addClass("tdActive")  //添加高亮选中背景颜色

            //打开弹窗
            lc.openModal("#SelectModal");
        })
    });

    //查询按钮
    $("#SelectModal .Search").click(function () {
        var SelectedTypeText = $("#SelectModal .touB").text();//类型文本

        var zdyjType = $("#SelectModal .touB").attr("zdyjType");//诊断依据1 2 3
        zdyjType = zdyjType == undefined ? 0 : zdyjType;

        var SearchStr = $("#SelectModal .SearchStr").val();//检索条件
        var SelectedVal = $("#SelectModalModalTable").find(".lcRadioTrue").attr("data-id");//已选中的值，用于检索后的选中绑定
        SelectedVal = SelectedVal == undefined ? "" : SelectedVal;
        switch (SelectedTypeText) {
            case "体检类别":
                GetDropDowmDataList("TJLB", SelectedVal, SearchStr);
                break;
            case "工种":
                GetDropDowmDataList("GZ", SelectedVal, SearchStr);
                break;
            case "车间":
                GetDropDowmDataList("CJ", SelectedVal, SearchStr);
                break;
            case "疾病名称":
                GetDropDowmDataList("JBMC", SelectedVal, SearchStr);
                break;
            case "检查医生":
                GetDropDowmDataList("JCYS", SelectedVal, SearchStr);
                break;
            case "评价医生":
                GetDropDowmDataList("PJYS", SelectedVal, SearchStr);
                break;
            case "汇总医生"://汇总医生//hurm 20250829
                GetDropDowmDataList("HZYS", SelectedVal, SearchStr);
                break;
            case "复查建议医生":
                GetDropDowmDataList("FCYS", SelectedVal, SearchStr);
                break;
            case "诊断依据":
                GetDropDowmDataList("ZDYJ" + zdyjType, SelectedVal, SearchStr);
                break;
        }
    });

    //确定按钮(将已选的值绑定到页面上)
    $("#SelectModal .SelectSaveYHYSBtn").click(function () {
        var SelectedTypeText = $("#SelectModal .touB").text();//获取类型文本
        var zdyjType = $("#SelectModal .touB").attr("zdyjType");//诊断依据1 2 3
        zdyjType = zdyjType == undefined ? 0 : zdyjType;

        var selectedVal = $("#SelectModalModalTable").find(".lcRadioTrue").attr("data-id");//获取已选的值
        selectedVal = selectedVal == undefined ? 0 : selectedVal;
        var selectedText = $("#SelectModalModalTable").find(".lcRadioTrue").parent().parent().parent().find(".text-left").text();
        selectedText = selectedText == undefined ? 0 : selectedText;
        switch (SelectedTypeText) {
            case "体检类别":
                $("#TJLBText").attr("data-id", selectedVal);
                $("#TJLBText").text(selectedText);
                break;
            case "工种":
                $("#GZText").attr("data-id", selectedVal);
                $("#GZText").text(selectedText);
                break;
            case "车间":
                $("#CJText").attr("data-id", selectedVal);
                $("#CJText").text(selectedText);
                break;
            case "疾病名称":
                $("#JBMCText").attr("data-id", selectedVal);
                $("#JBMCText").text(selectedText);
                //病史选择无时，清空病史，并置灰色
                if (selectedVal == "0" || selectedText == "无") {
                    BS_SetGray();
                } else {
                    BS_ClearGray();
                }
                break;
            case "检查医生":
                $("#JCYSText").attr("data-id", selectedVal);
                $("#JCYSText").text(selectedText);
                break;
            case "评价医生":
                $("#PJYSText").attr("data-id", selectedVal);
                $("#PJYSText").text(selectedText);
                break;
            case "汇总医生"://汇总医生//hurm 20250829
                $("#HZYSText").attr("data-id", selectedVal);
                $("#HZYSText").text(selectedText);
                break;
            case "复查建议医生":
                $("#FCYSText").attr("data-id", selectedVal);
                $("#FCYSText").text(selectedText);
                break;
            case "诊断依据":
                if (zdyjType == "1") {
                    $("#ZDYJ1Text").attr("data-id", selectedVal);
                    $("#ZDYJ1Text").text(selectedText);
                }
                else if (zdyjType == "2") {
                    $("#ZDYJ2Text").attr("data-id", selectedVal);
                    $("#ZDYJ2Text").text(selectedText);
                }
                else if (zdyjType == "3") {
                    $("#ZDYJ3Text").attr("data-id", selectedVal);
                    $("#ZDYJ3Text").text(selectedText);
                }
                break;
        }
        lc.closeModal("#SelectModal");
    });

    //体检类别、工种、车间、体检类别、疾病名称 列表行点击事件
    $(document).on("click", "#SelectModal table tbody tr", function () {
        var that = $(this).find("span");
        that.removeClass('lcRadioFalse').addClass("lcRadioTrue");
        that.parents().parents().parents().siblings("tr").find("td").find("span").removeClass('lcRadioTrue').addClass("lcRadioFalse");
        $(this).addClass("tdActive")  //添加高亮选中背景颜色
        $(this).siblings().removeClass("tdActive") //移除兄弟间的
    });
}



/**
 * 获取职业健康档案-职业评价（检查结果、诊断结论、处理意见、评价医生、评价时间）
 * @param {any} IsNew 是否重新生成新的综述（1重新生成 0不需要重新生成）
 */
function GetZYJKDA_ZYPJModel(IsNew) {
    if (g_tjbh == "" | g_tjcs == "") {
        lc.layMsg("请先选择人员");
        return false;
    }
    $.ajax({
        type: "post",
        url: "InformationAudit.ashx",
        data: {
            "dataType": "GetZYJKDA_ZYPJModel",
            "TJBH": g_tjbh,
            "TJCS": g_tjcs,
            "UserID": g_currUserID,
            "IsNew": IsNew
        },
        dataType: "json",
        async: false,
        success: function (data) {

            //初始化数据
            $("#InspectionResults1").html("");
            $("#InspectionResults2").val("");
            $("#InspectionResults3").val("");
            $("#xzjlBox .ulClickResultLeft li").removeClass("lihover");
            $("#DiagnosisConclusion").val("");
            $("#DiagnosisConclusion2").val("");
            $("#HandlingOpinions").val("");
            $("#HandlingOpinions2").val("");
            $("#PJYSText").attr("data-id", "0");
            $("#PJYSText").text("");
            $("#HZYSText").attr("data-id", "0");//汇总医生//hurm 20250829
            $("#HZYSText").text("");
            $("#PJSJ").val("");
            $("#xzjlBox .ulClickResultLeft li").removeClass("lihover");
            $("#xzjlBox .ulClickResultCenter").html('');
            $("#xzjlBox .ulClickResultRight").html('');

            if (data['RetCode'] == "1") {
                if (data.RetData != "" && data.RetData != null) {

                    //加载右侧目标疾病  疾病类型>疾病名称  复查 其它疾病或异常 未见异常
                    //顺序 复查 其它疾病或异常 未见异常 职业禁忌症>职业禁忌症疾病名称 疑似职业病>疑似职业病疾病名称
                    var _html = '';

                    var PJ_WJYC = data.RetData.PJ_WJYC;
                    var PJ_FC = data.RetData.PJ_FC;
                    var PJ_QTYC = data.RetData.PJ_QTYC;
                    var UserMBJBList = data.RetData.UserMBJBList;

                    //1职业禁忌证  2疑似职业病 3复查 4其它疾病或异常 5未见异常
                    if (PJ_WJYC == "1") {
                        //当前是未见异常
                        _html += '<li data-id="5" data-TypeOfDisease="5" class=""><span class="MBJBName">未见异常</span></li>';
                    } else {
                        if (PJ_FC == "1") {
                            _html += '<li data-id="3" data-TypeOfDisease="3" class=""><span class="MBJBName">复查</span></li>';
                        }
                        if (PJ_QTYC == "1") {
                            _html += '<li data-id="4" data-TypeOfDisease="4" class=""><span class="MBJBName">其它疾病或异常</span></li>';
                        }
                        var zyjjzHtml = '';
                        var yszybHtml = '';
                        if (UserMBJBList != null && UserMBJBList.length > 0) {
                            for (var i = 0; i < UserMBJBList.length; i++) {
                                if (UserMBJBList[i].TypeOfDisease == 1) {
                                    //职业禁忌证
                                    zyjjzHtml += '<li data-id="' + UserMBJBList[i].MBJBBH + '" data-TypeOfDisease="' + UserMBJBList[i].TypeOfDisease + '" class=""><span>' + '职业禁忌证> </span><span class="MBJBName">' + UserMBJBList[i].MBJBName + '</span></li>';
                                } else {
                                    //疑似职业病
                                    yszybHtml += '<li data-id="' + UserMBJBList[i].MBJBBH + '" data-TypeOfDisease="' + UserMBJBList[i].TypeOfDisease + '" class=""><span>' + '疑似职业病> </span><span class="MBJBName">' + UserMBJBList[i].MBJBName + '</span></li>';
                                }
                            }
                        }
                        _html += zyjjzHtml;
                        _html += yszybHtml;

                    }
                    $("#xzjlBox .ulClickResultRight").html(_html);

                    var InspectionResults = data.RetData.InspectionResults;
                    InspectionResults = InspectionResults == null ? "" : InspectionResults;
                    var DiagnosisConclusion = data.RetData.DiagnosisConclusion;
                    DiagnosisConclusion = DiagnosisConclusion == null ? "" : DiagnosisConclusion;
                    var HandlingOpinions = data.RetData.HandlingOpinions;
                    HandlingOpinions = HandlingOpinions == null ? "" : HandlingOpinions;

                    //检查结果
                    $("#InspectionResults2").css("display", "none");//textarea
                    $("#InspectionResults1").css("display", "block");//div
                    if (InspectionResults != "") {
                        $("#InspectionResults1").html(InspectionResults);
                        var val = $("#InspectionResults1").html();
                        val = val.replace(/<br\s*\/?>/gi, "\r\n");
                        val = val.replace(/&lt;/gi, "<");
                        val = val.replace(/&gt;/gi, ">");
                        $("#InspectionResults2").val(val);
                        $("#InspectionResults3").val(val);
                    }

                    //诊断结论
                    if (DiagnosisConclusion != "") {
                        $("#DiagnosisConclusion").val(data.RetData.DiagnosisConclusion);
                        $("#DiagnosisConclusion2").val(data.RetData.DiagnosisConclusion);
                    }
                    //处理意见
                    if (HandlingOpinions != "") {
                        $("#HandlingOpinions").val(data.RetData.HandlingOpinions);
                        $("#HandlingOpinions2").val(data.RetData.HandlingOpinions);
                    }
                    //评价医生
                    if (data.RetData.PJYSBH != "" && data.RetData.PJYSBH != null && data.RetData.PJYSName != "" && data.RetData.PJYSName != null) {
                        $("#PJYSText").attr("data-id", data.RetData.PJYSBH);
                        $("#PJYSText").text(data.RetData.PJYSName);
                    }
                    //汇总医生//hurm 20250829
                    if (data.RetData.HZYSBH != "" && data.RetData.HZYSBH != null && data.RetData.HZYSName != "" && data.RetData.HZYSName != null) {
                        $("#HZYSText").attr("data-id", data.RetData.HZYSBH);
                        $("#HZYSText").text(data.RetData.HZYSName);
                    }
                    //评价时间
                    $("#PJSJ").val(data.RetData.PJSJ);
                }
            }
            else {
                showMsgModal(data['RetMsg'], "获取职业健康档案-职业评价-异常提示");
            }
        },
        error: function (XMLHttpRequest, textStatus, errorThrown) {
            showMsgModal("状态：" + textStatus + "<br/>出错提示：" + errorThrown, "获取职业健康档案-职业评价-出错提示");
        }
    });
}

/**
 * 生成用户目标疾病
 */
function MakeUserMBJB() {
    if (g_tjbh == "" | g_tjcs == "") {
        lc.layMsg("请先选择人员");
        return false;
    }
    $.ajax({
        type: "post",
        url: "InformationAudit.ashx",
        data: {
            "dataType": "MakeUserMBJB",
            "TJBH": g_tjbh,
            "TJCS": g_tjcs
        },
        dataType: "json",
        async: false,
        success: function (data) {
            //初始化数据 
            $("#DiagnosisConclusion").val("");
            $("#DiagnosisConclusion2").val("");
            $("#HandlingOpinions").val("");
            $("#HandlingOpinions2").val("");

            if (data['RetCode'] == "1") {
                if (data != "" && data != null) {

                    //诊断结论
                    if (data.ZDJL != null && data.ZDJL != "") {
                        var val = data.ZDJL;
                        val = val.replace(/<br\s*\/?>/gi, "\r\n");
                        val = val.replace(/&lt;/gi, "<");
                        val = val.replace(/&gt;/gi, ">");
                        $("#DiagnosisConclusion").val(val);
                        $("#DiagnosisConclusion2").val(val);
                    }

                    //处理意见
                    if (data.CLYJ != null && data.CLYJ != "") {
                        var val = data.CLYJ;
                        val = val.replace(/<br\s*\/?>/gi, "\r\n");
                        val = val.replace(/&lt;/gi, "<");
                        val = val.replace(/&gt;/gi, ">");
                        $("#HandlingOpinions").val(val);
                        $("#HandlingOpinions2").val(val);
                    }
                    lc.closeModal('#SureMakeMBJB');
                }
            }
            else {
                showMsgModal(data['RetMsg'], "职业健康档案-评价-职业评价-生成用户目标疾病-异常提示");
            }
        },
        error: function (XMLHttpRequest, textStatus, errorThrown) {
            showMsgModal("状态：" + textStatus + "<br/>出错提示：" + errorThrown, "职业健康档案-评价-职业评价-生成用户目标疾病-出错提示");
        }
    });
}

//鼠标经过操作栏前三项的操作列美向卞_ 20a1R 4 cwsa . ipa Suta m.pang,ot lyi,coutr。 m助 T0n7-2E， .ot.tackoerorc :fi1fioer ty nneainh:1.x tr-alinicmce;hoveCz
hoverMoveTabel()
function hoverMoveTabel() {
    $(document).on("mouseenter", "#ZDJYTableContent .fiveTd", function () {
        var thatIndex = $(this).parent().index()
        $(this).find("div").find(".operaBtnBox").css({ "bottom": "-100px" })
        if (thatIndex == 0) {
            $(this).find("div").find(".operaBtnBox").css({ "bottom": "-160px" })
        }
        if (thatIndex == 1) {
            $(this).find("div").find(".operaBtnBox").css({ "bottom": "-120px" })
        }
        if (thatIndex == 2) {
            $(this).find("div").find(".operaBtnBox").css({ "bottom": "-100px" })
        }
    })
}


/**
 * 获取诊断建议列表数据 
 */
function GetDiagnosisSuggestNewList() {
    if (g_tjbh == "" | g_tjcs == "") {
        lc.layMsg("请先选择人员");
        return false;
    }
    $.ajax({
        type: "post",
        url: "InformationAudit.ashx",
        data: {
            "dataType": "GetDiagnosisSuggestNewList",
            "TJBH": g_tjbh,
            "TJCS": g_tjcs
        },
        dataType: "json",
        async: false,
        success: function (data) {
            //【1894】 20231010 MRJ
            g_sugArr = [];

            $("#ZDJYTableContent .zyMainTable tbody").html("");
            if (data['RetCode'] == "1") {
                var list = data.RetData;
                var _html = '';
                if (list != null && list.length > 0) {
                    g_sugNum = list.length;
                    for (var i = 0; i < list.length; i++) {
                        g_sugArr.push(list[i]['DepartNo']);

                        if (list[i].Positive.indexOf("1") != "-1") {
                            _html += '<tr style="color:red" data-zhxmbh="' + list[i]["ZHXMBH"] + '" data-SortCode="' + list[i]["SortCode"] + ' " data-Guid="' + list[i]["Guid"] + ' "  data-DiagnosisNo="' + list[i]["DiagnosisNo"] + ' "  data-DepartName="' + list[i]["DepartName"] + ' " data-MajorPositiveOrder="' + list[i]["MajorPositiveOrder"] + '" >';
                        } else {
                            _html += '<tr data-zhxmbh="' + list[i]["ZHXMBH"] + ' " data-SortCode="' + list[i]["SortCode"] + ' " data-Guid="' + list[i]["Guid"] + ' "  data-DiagnosisNo="' + list[i]["DiagnosisNo"] + ' "  data-DepartName="' + list[i]["DepartName"] + ' " data-MajorPositiveOrder="' + list[i]["MajorPositiveOrder"] + '">';
                        }
                        _html += '<td style="width:5%">';
                        _html += '<label><span class="lcCheckBoxFalse allCh" name="checkbox" data-id="1"></span></label>';
                        _html += '</td>';
                        _html += '<td style="width:5%">' + (i + 1) + '</td>';

                        var DiagnosisName = list[i]['DiagnosisName'].replace(/&lt;/g, "@lt;").replace(/&gt;/g, "@gt;");
                        DiagnosisName = DiagnosisName.replace(/@lt;/g, "&lt;").replace(/@gt;/g, "&gt;");
                        DiagnosisName = DiagnosisName.replace("<", "&lt;");

                        //guojunjie at 20240808
                       // _html += '<td style="width:22%" class="text-left textAreaBoxZD">' + DiagnosisName + '</td>';
                        _html += '<td style="width:22%" class="text-left  textAreaBoxZD">';
                        if (DiagnosisName != "") {
                            _html += '<div>' + DiagnosisName + '</div><textarea name="gas" class="SuggestName" data-Guid="' + list[i]["Guid"] + ' "style="display: none; height: 138px;width: 100%;background: #fff;"onkeyup="TextAreaKeyUp()"></textarea>';
                        } else {
                            _html += '<div></div><textarea name="gas" class="SuggestName" data-Guid="' + list[i]["Guid"] + ' " style="display: none; height: 138px;width: 100%;background: #fff;" onkeyup="TextAreaKeyUp()"></textarea>';
                        }

                        var SuggestText = '';
                        var Suggest = list[i]['Suggest'];
                        if (Suggest != "" && Suggest != null && Suggest != undefined) {
                            //lc转译符
                            var strArr = Suggest.replace(/&lt;/g, "@lt;").replace(/&gt;/g, "@gt;");
                            strArr = strArr.split('&');
                            var firstChar = strArr[0].substr(0, 1);
                            var sortFlag = parseInt(firstChar);  //是否排序标志,第一个数字转换成功则为已经排序
                            for (var ar = 0; ar < strArr.length; ++ar) {
                                var subStr = "";
                                //lc转译符
                                strArr[ar] = strArr[ar].replace(/@lt;/g, "&lt;").replace(/@gt;/g, "&gt;");
                                if (ar != strArr.length - 1) {
                                    subStr = strArr[ar] + "<br/>";
                                }
                                else {
                                    subStr = strArr[ar];
                                }
                                SuggestText += subStr;
                            }
                        }

                        _html += '<td style="width:58%" class="text-left  textAreaBox">';
                        if (SuggestText != "") {
                            _html += '<div>' + SuggestText + '</div><textarea name="gas" class="SuggestText" data-Guid="' + list[i]["Guid"] + ' "style="display: none; height: 138px;width: 100%;background: #fff;"onkeyup="TextAreaKeyUp()"></textarea>';
                        } else {
                            _html += '<div></div><textarea name="gas" class="SuggestText" data-Guid="' + list[i]["Guid"] + ' " style="display: none; height: 138px;width: 100%;background: #fff;" onkeyup="TextAreaKeyUp()"></textarea>';
                        }

                        _html += '<td style="width:7%" class="fiveTd">';
                        _html += '<div style="z-index: 1; position: static;">';
                        _html += '<img src="Image/huiMoreIcon.png" class="hover moreIcon" alt="">';
                        _html += '<div class="operaBtnBox" style="display: none;z-index:9999999">';
                        _html += '<p class="zhiding"><img src="Image/zhidingIcon.png" alt="">置顶</p>';
                        _html += '<p class="shangyi"><img src="Image/lvTopIcon.png" alt="">上移</p>';
                        _html += '<p class="xiayi"><img src="Image/lvXiaIcon.png" alt="">下移</p>';
                        _html += '<p class="zhidi"><img src="Image/lvZhidiIcon.png" alt="">置尾</p>';
                        _html += '<p class="yidong"><img src="Image/lvXiaIcon.png" alt="">移到...</p>';
                        _html += '<p class="delDig"><img src="Image/hongDeleteIcon.png" alt="">删除</p>';
                        _html += '</div>';
                        _html += '</div>';
                        _html += '</td>';
                        _html += '</tr>';
                    }
                }
                $("#ZDJYTableContent .zyMainTable tbody").html(_html);
                setTableBg();
            }
            else {
                showMsgModal(data['RetMsg'], "获取诊断建议列表数据-异常提示");
            }
        },
        error: function (XMLHttpRequest, textStatus, errorThrown) {
            showMsgModal("状态：" + textStatus + "<br/>出错提示：" + errorThrown, "获取诊断建议列表数据-异常提示");
        }
    });
}

/**
 * 获取提醒诊断
 */
function GetReminderDiagnosisList() {
    if (g_tjbh == "" | g_tjcs == "") {
        lc.layMsg("请先选择人员");
        return false;
    }
    $.ajax({
        type: "post",
        url: "InformationAudit.ashx",
        data: {
            "dataType": "GetReminderDiagnosisList",
            "TJBH": g_tjbh,
            "TJCS": g_tjcs
        },
        dataType: "json",
        async: false,
        success: function (data) {
            if (data['RetCode'] == "1") {
                //诊断提醒
                $("#rightBot .chatBox").html('');
                $("#RemindList").html('');
                $("#digRemind").html('');
                var ReminderDiagnosisList = data.RetData;
                if (ReminderDiagnosisList != null && ReminderDiagnosisList.length > 0) {
                    for (var i = 0; i < ReminderDiagnosisList.length; i++) {
                        var listHtmlDiv = '';
                        var listHtmlMod = '';
                        var listHtmlDiv = '';
                        listHtmlDiv += '<div>';
                        listHtmlDiv += '<p class="chatPeople">' + ReminderDiagnosisList[i].XM + '[' + ReminderDiagnosisList[i].Time + ']:</p>';
                        listHtmlDiv += '<p class="linZColor">' + ReminderDiagnosisList[i].MsgContent + '</p>';
                        listHtmlDiv += '</div>';

                        listHtmlMod += '<div>';
                        listHtmlMod += '<p class="chatPeople">' + ReminderDiagnosisList[i].XM + '[' + ReminderDiagnosisList[i].Time + ']:</p>';
                        listHtmlMod += '<p>' + ReminderDiagnosisList[i].MsgContent + '</p>';
                        listHtmlMod += '</div>';
                        $("#RemindList").append(listHtmlMod);
                        $("#digRemind").append(listHtmlDiv);
                    }
                }
            }
            else {
                showMsgModal(data['RetMsg'], "获取诊断建议列表数据-异常提示");
            }
        },
        error: function (XMLHttpRequest, textStatus, errorThrown) {
            showMsgModal("状态：" + textStatus + "<br/>出错提示：" + errorThrown, "获取诊断建议列表数据-出错提示");
        }
    });
}



/**
 * 评价医生检索框 change事件
 * @param {any} obj
 */
function PJYSSearchTextChange(obj) {
    var val = $(obj).val();
    LoadAllJCYSList(val);
}

/**加载所有的检查医生 */
function LoadAllJCYSList(searchStr) {
    $.ajax({
        type: "post",
        url: "InformationAudit.ashx",
        data: {
            "dataType": "GetGZRY_YSList",
            "searchStr": searchStr
        },
        dataType: "json",
        async: false,
        success: function (data) {
            $("#remindDiagnos  .ulSelectBox").html('<li><input id="txtSearchDoc" type="text" onpropertychange="PJYSSearchTextChange(this)"></li>');
            if (data['RetCode'] == "1") {
                var list = data.RetData;
                var _html = '';
                if (list != null && list.length > 0) {
                    for (var i = 0; i < list.length; i++) {
                        _html += '<li><a href="javascript:;" data-id="' + list[i].GKHM + '"><img class="selRadioFalse" alt="" src="Image/radioFalseIcon.png"><span>' + list[i].XM + '</span></a></li>';
                    }
                }
                $("#remindDiagnos  .ulSelectBox").append(_html);
            }
            else {
                showMsgModal(data['RetMsg'], "加载所有的检查医生-异常提示");
            }
        },
        error: function (XMLHttpRequest, textStatus, errorThrown) {
            showMsgModal("状态：" + textStatus + "<br/>出错提示：" + errorThrown, "加载所有的检查医生-出错提示");
        }
    });
}


//诊断提醒弹窗
function openRemindDia() {
    lc.openModal("#remindDiagnos");
    var container = $('#RemindList');
    container.scrollTop(container[0].scrollHeight);
}
function closeRemind() {
    BindPageRemindList();
}
//关闭右下脚弹窗
function closeRightBot() {
    $("#rightBot").hide();
    ChangeRemindMark();
}

//提醒诊断对话Model关闭事件
$(document).on("click", ".radioSelectBox .selected", function () {
    if ($(this).attr("data-direction") == "top") {
        var dom = $(this).siblings('.ulSelectBox');
        dom.css({ bottom: $(this).outerHeight() - 1 + "px", 'border-top': "1px solid #889299", 'border-bottom': "0" })
    }
    $(".radioSelectBox .ulSelectBox").toggle();
})
$("#remindDiagnos").click(function (event) {

    if ((!$(event.target).parents(".ulSelectBox").length == 1) && $(".radioSelectBox .ulSelectBox").css("display") == "block" && ($(event.target).parents(".selected").length == 0)) {
        $(".radioSelectBox .ulSelectBox").hide();
    }
})
$(document).on("click", ".radioSelectBox .ulSelectBox li a", function () {
    if ($($(this).find("img")).hasClass("selRadioFalse")) {
        $($(this).find("img")).removeClass("selRadioFalse").addClass("selRadioTrue");
        $($(this).find("img")).attr("src", "Image/radioTrueIcon.png");
    } else {
        $($(this).find("img")).removeClass("selRadioTrue").addClass("selRadioFalse");
        $($(this).find("img")).attr("src", "Image/radioFalseIcon.png");
    }
    var _this = this;
    var text = "";
    var dataId = "";
    $(this).parents(".ulSelectBox").find(".selRadioTrue").each(function () {
        text = text + $(this).siblings("span").html() + ",";
        dataId = dataId + $(this).parents("a").attr("data-id") + ",";
    })
    $(this).parents(".radioSelectBox").find(".slectContent").html(text);
    $(this).parents(".radioSelectBox").find(".slectContent").attr("data-id", dataId);
})




//头部选项夹切换（基本信息、症状、职业评价、复查、诊断证明书）
function OptionsFolderClick() {
    $(".tarNav li").each(function () {
        $(this).click(function () {
            var obj = $(this);
            if (g_tjbh == "" | g_tjcs == "") {
                lc.layMsg("请先选择人员");
                return false;
            }
            var Index = obj.attr("liIndex");//当前点击的页签
            var nowIndex = $(".tarNav li.active").attr("liindex");//当前被选中的页签
            if (Index == nowIndex) {
                return false;
            }
            var flag0 = "0";//基本信息页 
            var flag1 = "0";//症状页
            var flag2 = "0";//职业评价
            var flag3 = "0";//复查
            var flag4 = "0";//诊断证明书 
            switch (nowIndex) {
                case "0":
                    flag0 = CheckBaseInfoPageIsUpdate();
                    break;
                case "1":
                    flag1 = CheckZZPageIsUpdate();
                    break;
                case "2"://职业评价页，切换标签 有数据修改不提示，切换页签后不清空之前修改的数据
                    //flag2 = CheckZYPJPageIsUpdate();
                    ChangeTap(Index);
                    break;
                case "3":
                    flag3 = CheckFCPageIsUpdate();
                    break;
                case "4":
                    flag4 = CheckZDZMSPageIsUpdate();
                    break;
            }
            var saveType = "0";//保存数据类型（0基本信息、1症状、2职业评价、3复查、4诊断证明书）
            var msg = "";
            var flag = "0";//0表示没有信息修改  1表示有信息修改
            if (flag0 == "1") {
                flag = "1";
                msg = "当前人员“基本信息”有数据未保存，是否保存?";
                saveType = "0";
            } else if (flag1 == "1") {
                flag = "1";
                msg = "当前人员“症状”有数据未保存，是否保存?";
                saveType = "1";
            }
            else if (flag2 == "1") {
                flag = "1";
                msg = "当前人员“职业评价”有数据未保存，是否保存?";
                saveType = "2";
            }
            else if (flag3 == "1") {
                flag = "1";
                msg = "当前人员“复查”有数据未保存，是否保存?";
                saveType = "3";
            }
            else if (flag4 == "1") {
                flag = "1";
                msg = "当前人员“诊断证明书”有数据未保存，是否保存?";
                saveType = "4";
            }

            //绑定当前操作不是切换人
            $("#surBtnOut").attr("changeOne", "0");
            $("#cancelOut").attr("changeOne", "0");

            //绑定当前需要操作保存信息的用户信息的体检编号和体检次数
            $("#surBtnOut").attr("g_update_tjbh", g_tjbh);
            $("#surBtnOut").attr("g_update_tjcs", g_tjcs);
            $("#cancelOut").attr("g_update_tjbh", g_tjbh);
            $("#cancelOut").attr("g_update_tjcs", g_tjcs);

            //绑定切换后读取的用户信息的体检编号和体检次数
            $("#surBtnOut").attr("g_tjbh", g_tjbh);
            $("#surBtnOut").attr("g_tjcs", g_tjcs);
            $("#cancelOut").attr("g_tjbh", g_tjbh);
            $("#cancelOut").attr("g_tjcs", g_tjcs);

            if (flag == "1") {

                $("#OutModal .remoText").text(msg);
                $("#surBtnOut").attr("saveType", saveType);
                $("#surBtnOut").attr("JumpIndex", Index);

                $("#cancelOut").attr("JumpIndex", Index);
                $("#cancelOut").attr("saveType", saveType);

                lc.openModal("#OutModal");
            }
            else {
                $(".tarNav li").removeClass('active');
                $(".tarNav li").eq(Index).addClass('active');
                //显示 Index 0基本信息；1症状；2职业评价；3复查；4诊断证明书
                $(".conTenBox .jbxxTarBar").addClass("hide");
                $(".conTenBox .zzTarBar").addClass("hide");
                $(".conTenBox .zypjTarBar").addClass("hide");
                $(".conTenBox .fcTarBar").addClass("hide");
                $(".conTenBox .zdzmsTarBar").addClass("hide");
                switch (Index) {
                    case "0":
                        $(".conTenBox .jbxxTarBar").removeClass("hide");
                        break;
                    case "1":
                        $(".conTenBox .zzTarBar").removeClass("hide");
                        break;
                    case "2":
                        $(".conTenBox .zypjTarBar").removeClass("hide");
                        break;
                    case "3":
                        $(".conTenBox .fcTarBar").removeClass("hide");
                        break;
                    case "4":
                        $(".conTenBox .zdzmsTarBar").removeClass("hide");
                        break;
                }

                var txt = $(".tarNav li").eq(Index).attr("data-text");
                if (txt == "职业评价" || txt == "复查" || txt == "诊断证明书") {
                    $("#ShenHe").hide();
                } else {
                    $("#ShenHe").show();
                }
            }
        })
    })


    //提示弹窗-保存按钮事件
    $("#surBtnOut").click(function () {
        var changeone = $(this).attr("changeone");//1表示当前切换了人
        var Index = $(this).attr("JumpIndex");//切换到第几个标签 （0基本信息、1症状、2职业评价、3复查、4诊断证明书）
        var saveType = $(this).attr("saveType");//保存哪部分的信息（0基本信息、1症状、2职业评价、3复查、4诊断证明书）

        var newTJBH = $("#surBtnOut").attr("g_tjbh");//切换到哪个人 tjbh
        var newTJCS = $("#surBtnOut").attr("g_tjcs");//切换到哪个人 tjcs

        var UpdateTJBH = $("#surBtnOut").attr("g_update_tjbh");//更新保存哪个人的数据 tjbh
        var UpdateTJCS = $("#surBtnOut").attr("g_update_tjcs");//更新保存哪个人的数据 tjcs

        var g_IsFromList = $(this).attr("g_IsFromList");//是否来自列表点击 0不是 1是 
        g_IsFromList = g_IsFromList == undefined ? "" : g_IsFromList;
        g_IsFromList = g_IsFromList == null ? "" : g_IsFromList;


        if (changeone == "0") {
            //当前操作是切换标签操作
            if (saveType == "0") {
                g_tjbh = UpdateTJBH;
                g_tjcs = UpdateTJCS;
                var flag = saveuserbaseinfo();
                lc.closeModal("#OutModal");
                if (flag == "0") {
                    return false;
                }
                g_tjbh = newTJBH;
                g_tjcs = newTJCS;
                BindBaseInfo("0");
                ChangeTap(Index);
            } else if (saveType == "1") {
                g_tjbh = UpdateTJBH;
                g_tjcs = UpdateTJCS;
                savezzinfo();
                lc.closeModal("#OutModal");
                g_tjbh = newTJBH;
                g_tjcs = newTJCS;
                LoadZZData();
                ChangeTap(Index);
            }
            else if (saveType == "2") {
                g_tjbh = UpdateTJBH;
                g_tjcs = UpdateTJCS;
                submitpj();
                GetZYJKDA_ZYPJModel("0");
                lc.closeModal("#OutModal");
            }
            else if (saveType == "3") {
                g_tjbh = UpdateTJBH;
                g_tjcs = UpdateTJCS;
                var flag = savefcinfo();
                lc.closeModal("#OutModal");
                if (flag == "0") {
                    return false;
                }
                g_tjbh = newTJBH;
                g_tjcs = newTJCS;
                GetFCTJXMList("");//获取复查项目列表
                GetUserFCInfoModel();//获取当前用户复查信息
                ChangeTap(Index);
            } else if (saveType == "4") {
                g_tjbh = UpdateTJBH;
                g_tjcs = UpdateTJCS;
                savezdzmsinfo();
                lc.closeModal("#OutModal");
                g_tjbh = newTJBH;
                g_tjcs = newTJCS;
                ResetZDZMSPage();
                GetZDZMS();
                ChangeTap(Index);
            }
        }
        else {
            //当前是切换人操作 
            $(".indexModalBox").addClass("hide");
            if (saveType == "0") {
                g_tjbh = UpdateTJBH;
                g_tjcs = UpdateTJCS;
                var flag = saveuserbaseinfo();
                lc.closeModal("#OutModal");
                if (flag == "0") {
                    return false;
                }
                g_tjbh = newTJBH;
                g_tjcs = newTJCS;
                BindBaseInfo("0"); //用户基本信息     
                LoadZZData();//症状相关 
                GetZYJKDA_ZYPJModel(1);//职业评价
                GetReminderDiagnosisList();//提醒诊断(弹窗中的数据、左下角列表的数据)
                GetDiagnosisSuggestNewList();//诊断建议列表  
                GetFCTJXMList("");//获取复查项目列表
                GetUserFCInfoModel();//获取当前用户复查信息 
                GetZDZMS();
                ChangeTap("0");
            } else if (saveType == "1") {
                g_tjbh = UpdateTJBH;
                g_tjcs = UpdateTJCS;
                savezzinfo();
                lc.closeModal("#OutModal");
                g_tjbh = newTJBH;
                g_tjcs = newTJCS;
                BindBaseInfo("0"); //用户基本信息     
                LoadZZData();//症状相关 
                GetZYJKDA_ZYPJModel(1);//职业评价
                GetReminderDiagnosisList();//提醒诊断(弹窗中的数据、左下角列表的数据)
                GetDiagnosisSuggestNewList();//诊断建议列表  
                GetFCTJXMList("");//获取复查项目列表
                GetUserFCInfoModel();//获取当前用户复查信息 
                GetZDZMS();
                ChangeTap("0");
            } else if (saveType == "2") {
                g_tjbh = UpdateTJBH;
                g_tjcs = UpdateTJCS;
                submitpj();
                g_tjbh = newTJBH;
                g_tjcs = newTJCS;
                lc.closeModal("#OutModal");
                BindBaseInfo("0"); //用户基本信息     
                LoadZZData();//症状相关 
                GetZYJKDA_ZYPJModel(1);//职业评价
                GetReminderDiagnosisList();//提醒诊断(弹窗中的数据、左下角列表的数据)
                GetDiagnosisSuggestNewList();//诊断建议列表  
                GetFCTJXMList("");//获取复查项目列表
                GetUserFCInfoModel();//获取当前用户复查信息 
                GetZDZMS();
                ChangeTap("0");
            } else if (saveType == "3") {
                g_tjbh = UpdateTJBH;
                g_tjcs = UpdateTJCS;
                var flag = savefcinfo();
                lc.closeModal("#OutModal");
                if (flag == "0") {
                    return false;
                }
                g_tjbh = newTJBH;
                g_tjcs = newTJCS;
                lc.closeModal("#OutModal");
                BindBaseInfo("0"); //用户基本信息     
                LoadZZData();//症状相关 
                GetZYJKDA_ZYPJModel(1);//职业评价
                GetReminderDiagnosisList();//提醒诊断(弹窗中的数据、左下角列表的数据)
                GetDiagnosisSuggestNewList();//诊断建议列表  
                GetFCTJXMList("");//获取复查项目列表
                GetUserFCInfoModel();//获取当前用户复查信息 
                GetZDZMS();
                ChangeTap("0");
            } else if (saveType == "4") {
                g_tjbh = UpdateTJBH;
                g_tjcs = UpdateTJCS;
                savezdzmsinfo();
                g_tjbh = newTJBH;
                g_tjcs = newTJCS;
                lc.closeModal("#OutModal");
                BindBaseInfo("0"); //用户基本信息     
                LoadZZData();//症状相关 
                GetZYJKDA_ZYPJModel(1);//职业评价
                GetReminderDiagnosisList();//提醒诊断(弹窗中的数据、左下角列表的数据)
                GetDiagnosisSuggestNewList();//诊断建议列表  
                GetFCTJXMList("");//获取复查项目列表
                GetUserFCInfoModel();//获取当前用户复查信息 
                GetZDZMS();
                ChangeTap("0");
            }
            $(".indexModalBox").addClass("hide");
            if (g_IsFromList == "1") {
                return false;
            }
            CheckIsNeedUpdate_ZDJY_ZS(newTJBH);
        }
    })

    //退出按弹窗-取消事件
    $("#cancelOut").click(function () {
        var g_IsFromList = $(this).attr("g_IsFromList");//是否来自列表点击 0不是 1是 
        g_IsFromList = g_IsFromList == undefined ? "" : g_IsFromList;
        g_IsFromList = g_IsFromList == null ? "" : g_IsFromList;

        var changeone = $(this).attr("changeone");//1表示当前切换了人  
        var newTJBH = $("#surBtnOut").attr("g_tjbh");//切换到哪个人 tjbh
        var newTJCS = $("#surBtnOut").attr("g_tjcs");//切换到哪个人 tjcs
        var Index = $(this).attr("jumpIndex");//切换到哪个栏目

        g_tjbh = newTJBH;
        g_tjcs = newTJCS;

        if (changeone == "0") {
            //当前操作是切换标签操作
            lc.closeModal("#OutModal");
            ResetBasePage();
            ResetZZPage();
            ResetPJPage();
            ResetFCPage();
            ResetZDZMSPage();

            BindBaseInfo("0");
            LoadZZData();
            GetZYJKDA_ZYPJModel("0");
            GetReminderDiagnosisList();//提醒诊断(弹窗中的数据、左下角列表的数据)
            GetDiagnosisSuggestNewList();//诊断建议列表  
            GetFCTJXMList("");//获取复查项目列表
            GetUserFCInfoModel();//获取当前用户复查信息 
            GetZDZMS();
            ChangeTap(Index);
            var txt = $(".tarNav li").eq(Index).attr("data-text");
            if (txt == "职业评价" || txt == "复查" || txt == "诊断证明书") {
                $("#ShenHe").hide();
            } else {
                $("#ShenHe").show();
            }
        }
        else {
            //当前是切换人操作
            lc.closeModal("#OutModal");
            ResetBasePage();
            ResetZZPage();
            ResetPJPage();
            ResetFCPage();
            ResetZDZMSPage();

            BindBaseInfo("0");
            LoadZZData();
            GetZYJKDA_ZYPJModel("0");
            GetReminderDiagnosisList();//提醒诊断(弹窗中的数据、左下角列表的数据)
            GetDiagnosisSuggestNewList();//诊断建议列表  
            GetFCTJXMList("");//获取复查项目列表
            GetUserFCInfoModel();//获取当前用户复查信息 
            GetZDZMS();
            ChangeTap("0");
            var txt = $(".tarNav li").eq("0").attr("data-text");
            if (txt == "职业评价" || txt == "复查" || txt == "诊断证明书") {
                $("#ShenHe").hide();
            } else {
                $("#ShenHe").show();
            }
            if (g_IsFromList == "1") {
                $(".indexModalBox").addClass("hide");
                return false;
            }
            CheckIsNeedUpdate_ZDJY_ZS(newTJBH);
        }
    });
}

/**保存症状信息 */
function savezzinfo() {
    if (g_tjbh == "" | g_tjcs == "") {
        lc.layMsg("请先选择人员");
        return false;
    }
    if (g_auditStatus == "1") {
        //已审核
        return false;
    }
    if (g_sumover == "1") {
        return false;
    }
    var ZZDesc = $("#ZZDesc").val();
    if (ZZDesc == "") {
        MakeZZDesc();
    }
    g_zzUpateFlag = "1";

    var ZZInfo = "";

    //症状
    var ZZArry = [];
    $("#tableContentZZ tr").each(function () {
        //找到所有的td  0 1 2 3 一组  根据4个一组来排
        var TdDom = $(this).find("td");
        //第一组
        var SymptomsID1 = TdDom.eq(0).text();//SymptomsID 症状ID
        var SymptomsName1 = TdDom.eq(1).text();//项目名称
        var SeverityOfSymptoms1 = TdDom.eq(2).find(".degree").html();//程度 
        SeverityOfSymptoms1 = SeverityOfSymptoms1 == undefined ? "-" : SeverityOfSymptoms1;
        var AppearDate1 = TdDom.eq(3).find(".AppearDate").val();//出现时间
        if (SymptomsID1 != "0" && SymptomsID1 != "") {
            var json1 = {
                ID: 0,
                TJBH: 0,
                TJCS: 0,
                SymptomsID: SymptomsID1,
                SeverityOfSymptoms: SeverityOfSymptoms1,
                SymptomsName: SymptomsName1,
                AppearDate: AppearDate1,
                CheckDate: '',
                CheckDoctor: '',
                LightShow: false
            };
            ZZArry.push(json1);
        }


        //第二组
        var SymptomsID2 = TdDom.eq(4).text();//SymptomsID 症状ID
        var SymptomsName2 = TdDom.eq(5).text();//项目名称
        var SeverityOfSymptoms2 = TdDom.eq(6).find(".degree").html();//程度 
        SeverityOfSymptoms2 = SeverityOfSymptoms2 == undefined ? "-" : SeverityOfSymptoms2;
        var AppearDate2 = TdDom.eq(7).find(".AppearDate").val();//出现时间
        if (SymptomsID2 != "0" && SymptomsID2 != "") {
            var json2 = {
                ID: 0,
                TJBH: 0,
                TJCS: 0,
                SymptomsID: SymptomsID2,
                SeverityOfSymptoms: SeverityOfSymptoms2,
                SymptomsName: SymptomsName2,
                AppearDate: AppearDate2,
                CheckDate: '',
                CheckDoctor: '',
                LightShow: false
            };
            ZZArry.push(json2);
        }


        //第三组
        var SymptomsID3 = TdDom.eq(8).text();//SymptomsID 症状ID
        var SymptomsName3 = TdDom.eq(9).text();//项目名称
        var SeverityOfSymptoms3 = TdDom.eq(10).find(".degree").html();//程度
        SeverityOfSymptoms3 = SeverityOfSymptoms3 == undefined ? "-" : SeverityOfSymptoms3;
        var AppearDate3 = TdDom.eq(11).find(".AppearDate").val();//出现时间
        if (SymptomsID3 != "0" && SymptomsID3 != "") {
            var json3 = {
                ID: 0,
                TJBH: 0,
                TJCS: 0,
                SymptomsID: SymptomsID3,
                SeverityOfSymptoms: SeverityOfSymptoms3,
                SymptomsName: SymptomsName3,
                AppearDate: AppearDate3,
                CheckDate: '',
                CheckDoctor: '',
                LightShow: false
            };
            ZZArry.push(json3);
        }

    });

    //症状描述
    var ZZDesc = $("#ZZDesc").val();
    if (ZZDesc == "") {
        //如果症状为空，根据用户症状程度来生成
        MakeZZDesc();
        ZZDesc = $("#ZZDesc").val();
    }
    //检查医生
    var JCYSID = $("#JCYSText").attr("data-id");
    if (JCYSID == "") {
        if (g_currUserType == "2") {
            lc.layMsg('检查医生不能为空!');
            return;
        }
    }
    JCYSID = JCYSID == "" ? g_currUserID : JCYSID;
    var JCYSName = $("#JCYSText").text();
    //检查日期
    var JCRQ = $("#JCRQ").val();

    ZZInfo = {
        ZZList: ZZArry,
        ZZDesc: ZZDesc,
        JCYSID: JCYSID,
        JCYSName: JCYSName,
        JCRQ: JCRQ,
        TJBH: g_tjbh,
        TJCS: g_tjcs
    };

    $.ajax({
        type: "post",
        url: "InformationAudit.ashx",
        data: {
            "dataType": "SaveZYJKDAPJZZInfo",
            "ZZInfo": JSON.stringify(ZZInfo)
        },
        dataType: "json",
        async: false,
        success: function (data) {
            if (data['RetCode'] == "1") {
                lc.layMsg("保存成功！");
                LoadZZData();
            }
            else {
                showMsgModal(data['RetMsg'], "职业健康档案评价-保存症状信息-异常提示");
            }
        },
        error: function (XMLHttpRequest, textStatus, errorThrown) {
            showMsgModal("状态：" + textStatus + "<br/>出错提示：" + errorThrown, "职业健康档案评价-保存症状信息-出错提示");
        }
    });
}


/**保存复查信息 */
function savefcinfo() {
    if (g_auditStatus == "0") {
        //未审核
        return false;
    }
    if (g_sumover == "1") {
        return false;
    }
    if (g_tjbh == "" | g_tjcs == "") {
        lc.layMsg("请先选择人员");
        return false;
    }
    //获取复查项目
    var ZHXMList = [];
    $(".fcDatalist li").each(function () {
        var ZHXMBH = $(this).attr("data-id");
        var ZHXM = $(this).text();
        ZHXMList.push({ ZHXMBH: ZHXMBH, ZHXM: ZHXM });
    });
    //【1891】202302 CJS 允许传递空数组的复查项目
    /*
    if (ZHXMList.length == 0) {
        lc.layMsg("请先选择复查项目");
        return "0";
    }
    //*/
    var FCRQ = $("#FCRQ").val();//复查日期
    var FCYS = $("#FCYSText").attr("data-id");//复查医生 
    //【1892】202305 CJS 追加默认值| FCYS == "0"
    if (FCYS == undefined | FCYS == "" | FCYS == "-1" | FCYS == "0") {
        lc.layMsg("请先选择复查医生");
        return "0";
    }
    var ZYSX = $("#ZYSX").val();//注意事项
    var FCJY = $("#FCJY").val();//复查建议

    var json = JSON.stringify({
        TJBH: g_tjbh,
        TJCS: g_tjcs,
        ZHXMList: ZHXMList,
        FCRQ: FCRQ,
        FCYS: FCYS,
        ZYSX: ZYSX,
        FCJY: FCJY,
        UserID: g_currUserID
    });

    $.ajax({
        type: "post",
        url: "InformationAudit.ashx",
        data: {
            "dataType": "SaveFCInfo",
            "saveInfo": json
        },
        dataType: "json",
        async: false,
        success: function (data) {
            if (data['RetCode'] == "1") {
                lc.layMsg("保存成功！");
                g_fcUpdateFlag = "0";
                GetUserFCInfoModel();
            }
            else {
                showMsgModal(data['RetMsg'], "职业健康档案评价-保存复查信息异常提示");
            }
        },
        error: function (XMLHttpRequest, textStatus, errorThrown) {
            showMsgModal("状态：" + textStatus + "<br/>出错提示：" + errorThrown, "职业健康档案评价-保存复查信息出错提示");
        }
    });
}

/**保存诊断证明书 */
function savezdzmsinfo() {
    //未审核 不能操作
    if (g_auditStatus == "0") {
        return false;
    }
    //已评价不能操作 
    if (g_sumover == "1") {
        return false;
    }
    if (g_tjbh == "" | g_tjcs == "") {
        lc.layMsg("请先选择人员");
        return false;
    }
    //文件号
    var WJH = $("#WJH").val();
    //职业接触史
    var ZYJCS = $("#ZYJCS").val();
    //临床表现
    var LCBX = $("#LCBX").val();
    //实验检查结果
    var XYSJCJG = $("#XYSJCJG").val();

    //诊断依据
    var ZDBZ = $("#ZDYJ1Text").attr("data-id");
    ZDBZ = ZDBZ == "" ? 0 : ZDBZ;
    var ZDBZ2 = $("#ZDYJ2Text").attr("data-id");
    ZDBZ2 = ZDBZ2 == "" ? 0 : ZDBZ2;
    var ZDBZ3 = $("#ZDYJ3Text").attr("data-id");
    ZDBZ3 = ZDBZ3 == "" ? 0 : ZDBZ3;

    var ZDZMSModel = {
        TJBH: g_tjbh,
        TJCS: g_tjcs,
        WJH: WJH,
        ZYJCS: ZYJCS,
        LCBX: LCBX,
        XYSJCJG: XYSJCJG,
        ZDBZ: ZDBZ,
        ZDBZ2: ZDBZ2,
        ZDBZ3: ZDBZ3
    };
    $.ajax({
        type: "post",
        url: "InformationAudit.ashx",
        data: {
            "dataType": "SaveZDZMSMode",
            "ZDZMSModel": JSON.stringify(ZDZMSModel)
        },
        dataType: "json",
        async: false,
        success: function (data) {
            if (data['RetCode'] == "1") {
                lc.layMsg("保存成功！");
                GetZDZMS();
            }
            else {
                showMsgModal(data['RetMsg'], "职业健康档案评价-保存诊断证明书信息-异常提示");
            }
        },
        error: function (XMLHttpRequest, textStatus, errorThrown) {
            showMsgModal("状态：" + textStatus + "<br/>出错提示：" + errorThrown, "职业健康档案审核-保存诊断证明书信息-出错提示");
        }
    });
}

//获取单位列表
//searchStr 检索条件 单位编号或单位名称 
function GetDWList(searchStr) {
    $.ajax({
        type: "post",
        url: "InformationAudit.ashx",
        data: {
            "dataType": "GetDWListBySearch",
            "searchStr": searchStr
        },
        dataType: "json",
        async: false,
        success: function (data) {
            if (data['RetCode'] == "1") {
                $("#dwSpan").attr("data-id", 0);
                $("#dwSpan").text("全部");
                //清空下拉框区域
                $("#dwListBox li").each(function (i, v) {
                    if (i > 1) {
                        $(this).remove();
                    }
                });
                var list = data['RetData'];
                if (list != null && list.length > 0) {
                    for (var i = 0; i < list.length; i++) {
                        $("#dwListBox").append('<li><a href="javascript:;" data-id="' + list[i].DWBH + '">' + list[i].DWMC + '</a></li>');

                        //【1891】202303 CJS 最多取50条记录，以免加载过慢，系统卡住
                        if (i == 49) {
                            break;
                        }
                    }
                }
            }
            else {
                showMsgModal(data['RetMsg'], "获取单位下拉框数据异常提示");
            }
        },
        error: function (XMLHttpRequest, textStatus, errorThrown) {
            showMsgModal("状态：" + textStatus + "<br/>出错提示：" + errorThrown, "获取单位下拉框数据异常提示");
        }
    });
}

//检索单位相关 有问题 需要修改
function SearchDWKeyDown() {
    var search = $("#txtSearchDW").val();
    if (search == undefined) {
        search = "";
    }
    $("#txtSearchDW").val(search);
    GetDWList(search);
}

function SearchDWKeyUp() {
    var search = $("#txtSearchDW").val();
    if (search == undefined) {
        search = "";
    }
    $("#txtSearchDW").val(search);
    GetDWList(search);
}

//输入框点击回车自动聚焦下一个输入框
function focusNextInput(thisInput) {
    var inputs = document.getElementsByTagName("input");
    for (var i = 0; i < inputs.length; i++) {
        // 如果是最后一个，则焦点回到第一个
        if (i == (inputs.length - 1)) {
            inputs[0].focus();
            break;
        } else if (thisInput == inputs[i]) {
            inputs[i + 1].focus();
            break; //不加最后一行eles就直接回到第一个输入框
        }
    }
}

//回车触发函数 
$(".conTenBox input").keydown(function (event) {
    if (event.keyCode == 13) {
        focusNextInput(this);
    }
});
//添加有害因素弹窗
$("#ZYModal input").keydown(function (event) {
    if (event.keyCode == 13) {
        focusNextInput(this);
    }
});


//斑马纹
//表格斑马纹设置 
function setTableBg() {



    //有害因素table
    $("#YHYSModalTable table tbody tr").each(function (i, v) {
        if (i % 2 == 0) {
            $(this).css("background", "#fff");
        } else {
            $(this).css("background", "#E9F2F9");
        }
    })

    //汇总医生table //hurm 20251009
    $("#HZYSModalTable table tbody tr").each(function (i, v) {
        if (i % 2 == 0) {
            $(this).css("background", "#fff");
        } else {
            $(this).css("background", "#E9F2F9");
        }
    })

    //职业史 有害因素
    $("#ZYSYHYSTable table tbody tr").each(function (i, v) {
        if (i % 2 == 0) {
            $(this).css("background", "#fff");
        } else {
            $(this).css("background", "#E9F2F9");
        }
    })

    //职业史 列表
    $("#ZyS .ZyTable tr").each(function (i, v) {
        if (i % 2 == 0) {
            $(this).css("background", "#fff");
        } else {
            $(this).css("background", "#E9F2F9");
        }
    });

    //职业评价 诊断建议列表
    $("#zdjyResult .table .daBox tr").each(function (i, v) {
        if (i % 2 == 0) {
            $(this).css("background", "#fff");
        } else {
            $(this).css("background", "#E9F2F9");
        }
    });

    //添加诊断 列表
    $("#InitAddDiagUiDiagTable tbody tr").each(function (i, v) {
        if (i % 2 == 0) {
            $(this).css("background", "#fff");
        } else {
            $(this).css("background", "#E9F2F9");
        }
    });
    $("#WaitAddTable tbody tr").each(function (i, v) {
        if (i % 2 == 0) {
            $(this).css("background", "#fff");
        } else {
            $(this).css("background", "#E9F2F9");
        }
    });

    //历次结论对比 
    $("#LCJLDBTab table tr").each(function (i, v) {
        if (i % 2 == 0) {
            $(this).css("background", "#fff");
        } else {
            $(this).css("background", "#E9F2F9");
        }
    });

    //明细结果
    $(".mxjgModaltabel table tr").each(function (i, v) {
        if (i % 2 == 0) {
            $(this).css("background", "#fff");
        } else {
            $(this).css("background", "#E9F2F9");
        }
    });

    //未检项目
    $("#WJXMTable .daBox tr").each(function (i, v) {
        if (i % 2 == 0) {
            $(this).css("background", "#fff");
        } else {
            $(this).css("background", "#E9F2F9");
        }
    });
}



////表格多选事件
//tableCheckAll()
//function tableCheckAll() {
//    var flag = true;
//    $(".tableHeader").find(".lcCheckBoxFalse").click(function () {
//        if (flag) {
//            $(".tableContent").find("table").find("tr").find(".lcCheckBoxFalse").each(function () {
//                $(this).removeClass("lcCheckBoxFalse").addClass("lcCheckBoxTrue")
//                $(this).addClass("trActive")
//            })
//            flag = false;
//        }
//        else {
//            $(".tableContent").find("table").find("tr").find(".lcCheckBoxTrue").each(function () {
//                $(this).removeClass("lcCheckBoxTrue").addClass("lcCheckBoxFalse")
//                $(this).removeClass("trActive")

//            })
//            flag = true;
//        }
//    })
//}

//添加诊断人员列表点击事件
$(document).on("click", "#addDiagnos .detailLeft>div", function () {
    if ($(this).hasClass("active")) {
        return false;
    }
    else {
        $(this).siblings(".active").removeClass("active").find("img").attr("src", "Image/huiRgihtIcon.png");
        $(this).addClass("active").find("img").attr("src", "Image/whiteRightIcon.png");
        var departName = $(this).attr("data-DepartName");
        var departID = $(this).attr("data-DepartID");
        g_diagDepartNo = departID;
        g_diagDepartName = departName;

        $.ajax({
            type: "post",
            url: "InformationAudit.ashx",
            data: {
                //【1893】20230916 CJS 给职业病评价页面添加诊断功能回滚1892版本
                "dataType": "FindDiag_Old",
                //"dataType": "FindDiag",
                "tjbh": g_tjbh,
                "tjcs": g_tjcs,
                "departID": departID,
                "matchStr": ""
            },
            dataType: "json",
            async: false,
            success: function (data) {
                InitAddDiagUiDiag(data['RetData']);
            },
            error: function (XMLHttpRequest, textStatus, errorThrown) {
                showMsgModal("状态：" + textStatus + "<br/>出错提示：" + errorThrown);
            }
        });
    }
})

//鼠标经过... 事件
$(document).on("mouseenter ", ".lisCheckBox .fiveTd>div", function () {
    $(".lisCheckBox .fiveTd>div .operaBtnBox").hide();
    $(this).css({ zIndex: "100", position: "relative" });
    $(this).find(".moreIcon").attr("src", "Image/heiMoreIcon.png");
    $(this).find(".operaBtnBox").show();
})
function hideoperaBtnBox(parentDom) {

    $(parentDom).find(".moreIcon").attr("src", "Image/huiMoreIcon.png");
    $(parentDom).find(".operaBtnBox").hide();
    $(parentDom).css({ zIndex: "100", position: "static" });
}
$(document).on("mouseleave ", ".lisCheckBox .fiveTd>div", function () {
    hideoperaBtnBox(this)
})
//诊断移动到
$(document).on("click", ".lisCheckBox .fiveTd .yidong", function () {
    //未审核 不能操作
    if (g_auditStatus == "0") {
        return false;
    }
    //已评价不能操作 
    if (g_sumover == "1") {
        return false;
    }
    //onkeyup='MovePositionBoxKeyUp()'
    var dom = "<div class='yidongAsk' style='line-height:32px;'><span class='fl'>移动到第</span>"
    dom += "<input class='fl' id='MovePositionValue'  style='width:40px;padding:0px 10px;border:1px solid #000;height:30px;line-height:30px;margin:0 20px;'>行"
    dom += "</div>";
    var _this = this;
    lc.askPop({
        tittle: "移动到",
        content: dom,
        btn: ["确认", "取消"],
        success: function () {

            var strIndex = $("#MovePositionValue").val();
            if (IsEmpty(strIndex) == true) {  //为空
                lc.layMsg("请输入数字！");
                return;
            }
            var index = parseInt(strIndex);
            //是否是最后一个标志，当为最后一个时，设置排序码为当前最大而不是最后一个排序，
            //因为最后一个的排序码不一定最大，重大阳性的排序码可能会比普通的大
            if (index > g_sugNum) {
                index = g_sugNum;
            }
            //当前行
            var currentDom = $(_this).parents("tr");
            var curGuid = currentDom.attr("data-guid");
            var curIndex = currentDom.find("td:nth-child(2)").html();

            //指定行
            var moveDom = $("#ZDJYTableContent tr:nth-child(" + index + ")");
            var moveSortCode = moveDom.find("td:nth-child(2)").html();
            var movePositiveOrder = moveDom.attr("data-MajorPositiveOrder");

            if (IsEmpty(index) == true) {  //为空 
                return;
            }
            else if (index == curIndex) { //相等
                lc.closeAskPop();
                return;
            }
            else if (index < 1) {  //输入负数
                lc.closeAskPop();
                return;
            }
            if (curIndex > index) {  //往上移动
                index -= 1;
            }
            $.ajax({
                type: "post",
                url: "InformationAudit.ashx",
                data: {
                    "dataType": "MovePositionDiag",
                    "tjbh": g_tjbh,
                    "tjcs": g_tjcs,
                    "index": index,
                    "moveSortCode": moveSortCode,
                    "movePositiveOrder": movePositiveOrder,
                    "curGuid": curGuid
                },
                dataType: "json",
                async: false,
                success: function (data) {
                    if (data['RetCode'] == "1") {
                        GetDiagnosisSuggestNewList();
                        lc.layMsg("移动成功！");
                    }
                    else {
                        showMsgModal(data['RetMsg']);
                    }
                },
                error: function (XMLHttpRequest, textStatus, errorThrown) {
                    showMsgModal("状态：" + textStatus + "<br/>移动-出错提示：" + errorThrown);
                }
            });

            lc.closeAskPop();
        }
    })
})



//置顶诊断
$(document).on("click", ".lisCheckBox .fiveTd .zhiding", function () {
    //未审核 不能操作
    if (g_auditStatus == "0") {
        return false;
    }
    //已评价不能操作 
    if (g_sumover == "1") {
        return false;
    }
    var otherGuid = $(this).parents("tr").prev("tr").attr("data-Guid")
    var otherSortCode = $(this).parents("tr").prev("tr").attr("data-SortCode");

    var myGuid = $(this).parents("tr").attr("data-Guid")
    var mySortCode = $(this).parents("tr").attr("data-SortCode");

    if (IsEmpty(otherGuid) == true || IsEmpty(otherSortCode) == true) {
        showMsgModal("当前已经是第一个！", "指定诊断提示");
        return false;
    }
    $.ajax({
        type: "post",
        url: "InformationAudit.ashx",
        data: {
            "dataType": "TopDiag",
            "guid": myGuid,
            "sortCode": mySortCode,
            "tjbh": g_tjbh,
            "tjcs": g_tjcs
        },
        dataType: "json",
        async: false,
        success: function (data) {
            if (data['RetCode'] == "1") {
                GetDiagnosisSuggestNewList();
            }
            else {
                showMsgModal(data['RetMsg']);
            }
        },
        error: function (XMLHttpRequest, textStatus, errorThrown) {
            showMsgModal("状态：" + textStatus + "<br/>置顶诊断-出错提示：" + errorThrown);
        }
    });
})

//置尾诊断
$(document).on("click", ".lisCheckBox .fiveTd .zhidi", function () {
    //未审核 不能操作
    if (g_auditStatus == "0") {
        return false;
    }
    //已评价不能操作 
    if (g_sumover == "1") {
        return false;
    }

    var myGuid = $(this).parents("tr").attr("data-Guid");
    var mySortCode = $(this).parents("tr").attr("data-SortCode");

    var otherGuid = $(this).parents("tr").next("tr").attr("data-Guid");
    var otherSortCode = $(this).parents("tr").next("tr").attr("data-SortCode");
    var otherPositiveOrder = $(this).parents("tr").next("tr").attr("data-MajorPositiveOrder");

    if (IsEmpty(otherGuid) == true || IsEmpty(otherSortCode) == true) {
        showMsgModal("当前已经是最后一个！", "诊断建议置尾诊断提示");
        return false;
    }

    $.ajax({
        type: "post",
        url: "InformationAudit.ashx",
        data: {
            "dataType": "BottomDiag",
            "guid": myGuid,
            "tjbh": g_tjbh,
            "tjcs": g_tjcs
        },
        dataType: "json",
        async: false,
        success: function (data) {
            if (data['RetCode'] == "1") {
                GetDiagnosisSuggestNewList();
            }
            else {
                showMsgModal(data['RetMsg']);
            }
        },
        error: function (XMLHttpRequest, textStatus, errorThrown) {
            showMsgModal("状态：" + textStatus + "<br/>置顶诊断-出错提示：" + errorThrown);
        }
    });
})

//诊断建议上移
$(document).on("click", ".lisCheckBox .fiveTd .shangyi", function () {
    //未审核 不能操作
    if (g_auditStatus == "0") {
        return false;
    }
    //已评价不能操作 
    if (g_sumover == "1") {
        return false;
    }
    var otherGuid = $(this).parents("tr").prev("tr").attr("data-Guid");
    var otherSortCode = $(this).parents("tr").prev("tr").attr("data-SortCode");
    var otherPositiveOrder = $(this).parents("tr").prev("tr").attr("data-MajorPositiveOrder");

    var myGuid = $(this).parents("tr").attr("data-Guid");
    var mySortCode = $(this).parents("tr").attr("data-SortCode");
    var myPositiveOrder = $(this).parents("tr").attr("data-MajorPositiveOrder");

    if (IsEmpty(otherGuid) == true || IsEmpty(otherSortCode) == true) {
        showMsgModal("当前已经是第一个！", "诊断建议上移提示");
        return;
    }
    $.ajax({
        type: "post",
        url: "InformationAudit.ashx",
        data: {
            "dataType": "UpOrDowmDiag",
            "myGuid": myGuid,
            "mySortCode": otherSortCode,
            "myPositiveOrder": otherPositiveOrder,
            "otherGuid": otherGuid,
            "otherSortCode": mySortCode,
            "otherPositiveOrder": myPositiveOrder,
            "tjbh": g_tjbh,
            "tjcs": g_tjcs
        },
        dataType: "json",
        async: false,
        success: function (data) {
            if (data['RetCode'] == "1") {
                GetDiagnosisSuggestNewList();
            }
            else {
                showMsgModal(data['RetMsg']);
            }
        },
        error: function (XMLHttpRequest, textStatus, errorThrown) {
            showMsgModal("状态：" + textStatus + "<br/>诊断建议上移-出错提示：" + errorThrown);
        }
    });
})

//诊断建议下移
$(document).on("click", ".lisCheckBox .fiveTd .xiayi", function () {
    //未审核 不能操作
    if (g_auditStatus == "0") {
        return false;
    }
    //已评价不能操作 
    if (g_sumover == "1") {
        return false;
    }
    var myGuid = $(this).parents("tr").attr("data-Guid");
    var mySortCode = $(this).parents("tr").attr("data-SortCode");
    var myPositiveOrder = $(this).parents("tr").attr("data-MajorPositiveOrder");

    var otherGuid = $(this).parents("tr").next("tr").attr("data-Guid");
    var otherSortCode = $(this).parents("tr").next("tr").attr("data-SortCode");
    var otherPositiveOrder = $(this).parents("tr").next("tr").attr("data-MajorPositiveOrder");

    if (IsEmpty(otherGuid) == true || IsEmpty(otherSortCode) == true) {
        showMsgModal("当前已经是最后一个！", "诊断建议下移提示");
        return;
    }

    $.ajax({
        type: "post",
        url: "InformationAudit.ashx",
        data: {
            "dataType": "UpOrDowmDiag",
            "myGuid": myGuid,
            "mySortCode": otherSortCode,
            "myPositiveOrder": otherPositiveOrder,
            "otherGuid": otherGuid,
            "otherSortCode": mySortCode,
            "otherPositiveOrder": myPositiveOrder,
            "tjbh": g_tjbh,
            "tjcs": g_tjcs
        },
        dataType: "json",
        async: false,
        success: function (data) {
            if (data['RetCode'] == "1") {
                GetDiagnosisSuggestNewList();
            }
            else {
                showMsgModal(data['RetMsg']);
            }
        },
        error: function (XMLHttpRequest, textStatus, errorThrown) {
            showMsgModal("状态：" + textStatus + "<br/>诊断建议下移-出错提示：" + errorThrown);
        }
    });
})

//删除诊断
$(document).on("click", ".lisCheckBox .fiveTd .delDig", function () {
    //未审核 不能操作
    if (g_auditStatus == "0") {
        return false;
    }
    //已评价不能操作 
    if (g_sumover == "1") {
        return false;
    }
    var guid = $(this).parents("tr").attr("data-Guid");
    lc.askPop({
        //关闭询问框 lc.closeAskPop
        title: "删除诊断提示",
        content: "是否删除诊断！", //必填
        btn: ['是', '否'], //默认值单个按钮确认
        success: function () {
            lc.closeAskPop();
            g_HaveEdit = 1;
            $.ajax({
                type: "post",
                url: "InformationAudit.ashx",
                data: {
                    "dataType": "DelDiag", "guid": guid, "tjbh": g_tjbh, "tjcs": g_tjcs, "guidList": ""
                },
                dataType: "json",
                async: false,
                success: function (data) {
                    if (data['RetCode'] == "1") {
                        GetDiagnosisSuggestNewList();
                    }
                },
                error: function (XMLHttpRequest, textStatus, errorThrown) {
                    showMsgModal("状态：" + textStatus + "<br/>出错提示：" + errorThrown, "删除诊断提示");
                }
            });
        }, //第一个按钮回调函数 默认关闭询问框
        fail: function () {
            lc.closeAskPop();
        } //第二个按钮回调函数 默认关闭询问框
    })
})


//批量删除诊断 guojunjie at 20240808
//删除诊断  
$(document).on("click", ".zhyJItemRight .PLSC", function () {
    //未审核 不能操作
    if (g_auditStatus == "0") {
        return false;
    }
    //已评价不能操作 
    if (g_sumover == "1") {
        return false;
    }

    var guidList = "";
    var guidNum = 0;
    $("#ZDJYTableContent .zyMainTable tbody tr").each(function () {
        var guid = $(this).attr("data-Guid");
        var checkFlag = $(this).find(".allCh");
        if (checkFlag.hasClass("lcCheckBoxTrue")) {
            guidNum++;
            guidList += guid + ",";
        }
    });
    if (guidNum == 0) {
        showMsgModal("请选中要删除的建议行！", "批量删除诊断提示");
        return false;
    }

    guidList = guidList.substring(0, guidList.length - 1);

    lc.askPop({
        //关闭询问框 lc.closeAskPop
        title: "删除诊断提示",
        content: "是否删除诊断！", //必填
        btn: ['是', '否'], //默认值单个按钮确认
        success: function () {
            lc.closeAskPop();
            g_HaveEdit = 1;
            $.ajax({
                type: "post",
                url: "InformationAudit.ashx",
                data: {
                    "dataType": "DelDiag", "guid": "", "tjbh": g_tjbh, "tjcs": g_tjcs, "guidList": guidList
                },
                dataType: "json",
                async: false,
                success: function (data) {
                    if (data['RetCode'] == "1") {
                        GetDiagnosisSuggestNewList();
                    }
                },
                error: function (XMLHttpRequest, textStatus, errorThrown) {
                    showMsgModal("状态：" + textStatus + "<br/>出错提示：" + errorThrown, "删除诊断提示");
                }
            });
        }, //第一个按钮回调函数 默认关闭询问框
        fail: function () {
            lc.closeAskPop();
        } //第二个按钮回调函数 默认关闭询问框
    })
})


//同步顺序
$(document).on("click", ".zhyJItemRight .TBSX", function () {
    //未审核 不能操作
    if (g_auditStatus == "0") {
        return false;
    }
    //已评价不能操作 
    if (g_sumover == "1") {
        return false;
    }
    var guidList = "";//guid
    var zhxmbhList = ""; //组合项目编号
    $("#ZDJYTableContent .zyMainTable tbody tr").each(function () {
        var zhxmbh = $(this).attr("data-zhxmbh");
        var guid = $(this).attr("data-guid");
        zhxmbh = zhxmbh.replace(' ', '')
        if (zhxmbh != "") {
            zhxmbhList += zhxmbh += ",";
        }
        guid = guid.replace(' ', '')
        if (guid != "") {
            guidList += guid += ",";
        }
    });
    if (zhxmbhList == "") {
        showMsgModal("没有诊断建议，不能同步！", "同步顺序至诊断提示");
        return;
    }
    lc.askPop({
        //关闭询问框 lc.closeAskPop
        title: "同步顺序至诊断提示",
        content: "重排综述顺序，将删除原来的综述重新生成！是否继续！", //必填
        btn: ['是', '否'], //默认值单个按钮确认
        success: function () {
            lc.closeAskPop();
            zhxmbhList = zhxmbhList.substring(0, zhxmbhList.length - 1);
            guidList = guidList.substring(0, guidList.length - 1);
            $.ajax({
                type: "post",
                url: "InformationAudit.ashx",
                data: {
                    "dataType": "TBSX",
                    "tjbh": g_tjbh,
                    "tjcs": g_tjcs,
                    "guidList": guidList,
                    "zhxmbhList": zhxmbhList
                },
                dataType: "json",
                async: false,
                success: function (data) {
                    if (data['RetCode'] == "1") {
                        UpdateZs(data['RetData']);
                    }
                    else {
                        showMsgModal(data['RetMsg'], "同步顺序至诊断提示");
                    }
                },
                error: function (XMLHttpRequest, textStatus, errorThrown) {
                    showMsgModal("状态：" + textStatus + "<br/>出错提示：" + errorThrown, "同步顺序至诊断提示");
                }
            });
        }, //第一个按钮回调函数 默认关闭询问框
        fail: function () { lc.closeAskPop(); } //第二个按钮回调函数 默认关闭询问框
    })


});

//拆分诊断
$(document).on("click", ".zhyJItemRight .CFZD", function () {
    //未审核 不能操作
    if (g_auditStatus == "0") {
        return false;
    }
    //已评价不能操作 
    if (g_sumover == "1") {
        return false;
    }
    var guidList = "";
    var guidNum = 0;
    $("#ZDJYTableContent .zyMainTable tbody tr").each(function () {
        var guid = $(this).attr("data-Guid");
        var checkFlag = $(this).find(".allCh");
        if (checkFlag.hasClass("lcCheckBoxTrue")) {
            guidNum++;
            guidList += guid + ",";
        }
    });
    if (guidNum == 0) {
        showMsgModal("请选中要拆分的建议行！", "拆分诊断提示");
        return false;
    }
    guidList = guidList.substring(0, guidList.length - 1);
    $.ajax({
        type: "post",
        url: "InformationAudit.ashx",
        data: {
            "dataType": "BreakInMultDiag",
            "listGuid": guidList,
            "docterNo": g_currUserID,
            "docterName": g_currUserName,
            "tjbh": g_tjbh,
            "tjcs": g_tjcs
        },
        dataType: "json",
        async: false,
        success: function (data) {
            if (data['RetCode'] == "1") {
                GetDiagnosisSuggestNewList();
            }
            else {
                showMsgModal(data['RetMsg']);
            }
        },
        error: function (XMLHttpRequest, textStatus, errorThrown) {
            showMsgModal("状态：" + textStatus + "<br/>拆分诊断-出错提示：" + errorThrown);
        }
    });
});

//合并诊断
$(document).on("click", ".zhyJItemRight .HBZD", function () {
    //未审核 不能操作
    if (g_auditStatus == "0") {
        return false;
    }
    //已评价不能操作 
    if (g_sumover == "1") {
        return false;
    }
    var guidList = "";
    var guidNum = 0;
    $("#ZDJYTableContent .zyMainTable tbody tr").each(function () {
        var guid = $(this).attr("data-Guid");
        var checkFlag = $(this).find(".allCh");
        if (checkFlag.hasClass("lcCheckBoxTrue")) {
            guidNum++;
            guidList += guid + ",";
        }
    });

    if (guidNum == 0) {
        showMsgModal("请选中要合并的建议行！", "合并诊断提示");
        return false;
    }
    guidList = guidList.substring(0, guidList.length - 1);
    $.ajax({
        type: "post",
        url: "InformationAudit.ashx",
        data: {
            "dataType": "MergeDiag",
            "listGuid": guidList,
            "docterNo": g_currUserID,
            "docterName": g_currUserName,
            "tjbh": g_tjbh,
            "tjcs": g_tjcs
        },
        dataType: "json",
        async: false,
        success: function (data) {
            if (data['RetCode'] == "1") {
                GetDiagnosisSuggestNewList();
            }
            else {
                showMsgModal(data['RetMsg'], "合并诊断提示");
            }
        },
        error: function (XMLHttpRequest, textStatus, errorThrown) {
            showMsgModal("状态：" + textStatus + "<br/>合并诊断-出错提示：" + errorThrown, "合并诊断提示");
        }
    });
});

//添加诊断
$(document).on("click", ".zhyJItemRight .TJZD", function () {
    //未审核 不能操作
    if (g_auditStatus == "0") {
        return false;
    }
    //已评价不能操作 
    if (g_sumover == "1") {
        return false;
    }
    if (IsEmpty(g_tjbh) == true || IsEmpty(g_tjcs) == true) {
        showMsgModal("请先选择人员", "添加诊断提示");
        return false;
    }
    $.ajax({
        type: "post",
        url: "InformationAudit.ashx",
        data: {
            //【1893】20230916 CJS 给职业病评价页面添加诊断功能回滚1892版本
            "dataType": "AddDiagData_Old",
            //"dataType": "AddDiagData",
            "tjbh": g_tjbh,
            "tjcs": g_tjcs
        },
        dataType: "json",
        async: false,
        success: function (data) {
            if (data['RetCode'] == "1") {
                InitAddDiagUI(data);
                lc.openModal('#addDiagnos');
            }
            else {
                showMsgModal(data['RetMsg'], "添加诊断异常提示");
            }
        },
        error: function (XMLHttpRequest, textStatus, errorThrown) {
            showMsgModal("状态：" + textStatus + "<br/>合并诊断-出错提示：" + errorThrown, "添加诊断出错提示");
        }
    });
});


//添加建议 2024年6月26日
//$(document).on("click", ".zCitem2 .TJJY", function () {
//    //未审核 不能操作
//    if (g_auditStatus == "0") {
//        return false;
//    }
//    //已评价不能操作 
//    if (g_sumover == "1") {
//        return false;
//    }
//    if (IsEmpty(g_tjbh) == true || IsEmpty(g_tjcs) == true) {
//        showMsgModal("请先选择人员", "添加建议提示");
//        return false;
//    }
//    $.ajax({
//        type: "post",
//        url: "InformationAudit.ashx",
//        data: {       
//            "dataType": "AddDiagData_jy",
//            "tjbh": g_tjbh,
//            "tjcs": g_tjcs
//        },
//        dataType: "json",
//        async: false,
//        success: function (data) {
//            if (data['RetCode'] == "1") {
//                InitAddDiagUI(data);
//                lc.openModal('#addDiagnos');
//            }
//            else {
//                showMsgModal(data['RetMsg'], "添加建议异常提示");
//            }
//        },
//        error: function (XMLHttpRequest, textStatus, errorThrown) {
//            showMsgModal("状态：" + textStatus + "<br/>添加建议出错提示" + errorThrown, "添加建议出错提示");
//        }
//    });
//});



//增加诊断建议Modal双击事件
$(document).on("dblclick", "#addDiagnos .centerTableBox .tableContent tr", function () {
    //未审核 不能操作
    if (g_auditStatus == "0") {
        return false;
    }
    //已评价不能操作 
    if (g_sumover == "1") {
        return false;
    }
    var cloneDom = $(this).clone();
    $("#addDiagnos .rightTableBox .tableContent table ").append(cloneDom);
    $(this).remove();
    $("#addDiagnos .tableContent tr:odd").css("background", "#E9F2F9");
    $("#addDiagnos .tableContent tr:even").css("background", "#fff");
    var sugid = $(this).attr("data-SuId");
    g_sugArr.push(sugid);
    g_sugDbArr.push(sugid);
})
$(document).on("dblclick", "#addDiagnos .rightTableBox .tableContent tr", function () {
    //未审核 不能操作
    if (g_auditStatus == "0") {
        return false;
    }
    //已评价不能操作 
    if (g_sumover == "1") {
        return false;
    }
    var cloneDom = $(this).clone();
    $("#addDiagnos .centerTableBox .tableContent table ").append(cloneDom);
    $(this).remove();
    $("#addDiagnos .tableContent tr:odd").css("background", "#E9F2F9");
    $("#addDiagnos .tableContent tr:even").css("background", "#fff");
    var sugid = $(this).attr("data-SuId");
    RemoveArrItem(g_sugArr, sugid);
    RemoveArrItem(g_sugDbArr, sugid);
})

//添加诊断 确定
$("#addDiagnos .deterMineBtn").click(function () {
    //未审核 不能操作
    if (g_auditStatus == "0") {
        return false;
    }
    //已评价不能操作 
    if (g_sumover == "1") {
        return false;
    }
    lc.closeModal();
    g_HaveEdit = 1;
    var departIdList = "";
    var departNameList = "";
    var suIdList = "";
    var suNameList = "";
    var zhxmbhList = "";
    var length = $("#addDiagnos .rightTableBox .tableContent tr").length;

    $("#addDiagnos .rightTableBox .tableContent tr").each(function (i, v) {
        departIdList += $(this).find(".hiddenType").html();
        departNameList += $(this).find(".oneTd").html();
        suIdList += $(this).find(".twoTd").html();
        suNameList += $(this).find(".lastTd").html();
        zhxmbhList += $(this).attr("data-zhxmbh");
        if (i != length - 1) {
            departIdList += "&";
            departNameList += "&";
            suIdList += "&";
            suNameList += "&";
            zhxmbhList += ",";
        }
    });
    if (IsEmpty(departIdList) == true) {
        return;
    }
    $.ajax({
        type: "post",
        url: "InformationAudit.ashx",
        data: {
            "dataType": "AddMultDiag",
            "tjbh": g_tjbh,
            "tjcs": g_tjcs,
            "departIdList": departIdList,
            "departNameList": departNameList,
            "sugBhList": suIdList,
            "suNameList": suNameList,
            "docterNo": g_currUserID,
            "docterName": g_currUserName,
            "zhxmbhList": zhxmbhList
        },
        dataType: "json",
        async: false,
        success: function (data) {
            if (data['RetCode'] == 1) {
                g_sugDbArr = [];
                GetDiagnosisSuggestNewList();
                lc.layMsg("添加诊断成功！");
            }
            else {
                showMsgModal(data['RetMsg']);
            }
        },
        error: function (XMLHttpRequest, textStatus, errorThrown) {
            showMsgModal("状态：" + textStatus + "<br/>出错提示：" + errorThrown);
        }
    });
});


//更新综述(检查结果)
function UpdateZs(data) {
    $("#InspectionResults1").html('');
    $("#InspectionResults2").val("");
    if (IsEmpty(data) == true) {
        return;
    }
    var ZS = data;
    //修改综述 (检查结果)
    ZS = ZS.replace(/<br\s*\/?>/gi, "@br");
    ZS = ZS.replace(/</gi, "&lt;");
    ZS = ZS.replace(/>/gi, "&gt;");
    ZS = ZS.replace(/@br/gi, "<br>");

    $("#InspectionResults1").html(ZS);
    var val = $("#InspectionResults1").html();
    $("#InspectionResults2").val(val);
}

/**
 * 判断是否为空
 * @param {any} str
 */
function IsEmpty(str) {
    if (str == null || str == undefined || str == "") {
        return true;
    }
    return false;
}


//添加诊断界面
function InitAddDiagUI(data) {
    InitAddDiagUiKs(data['zhxmlist'], data['ksList']);
    InitAddDiagUiDiag(data['diagList']);
    $("#WaitAddTable").text("");
    $("#addDiagSearch").val("");
}

//科室数据
function InitAddDiagUiKs(zhxmData, ksData) {
    $("#InitAddDiagUiKsDiv").text("");
    var ui = "";
    for (var i = 0; i < zhxmData.length; ++i) {
        if (i == 0) {
            ui += '<div class="active" data-DepartName="' + ksData[i]["DepartName"] + '"  data-DepartID="' + ksData[i]["DepartID"] + '" >';
            ui += '<span  class="widKS" title="' + zhxmData[i]["zhxmmc"] + '">' + zhxmData[i]["zhxmmc"] + '</span>';
            ui += '<span style="display:none">' + zhxmData[i]["zhxmbh"] + '</span>';
            ui += '<img src="Image/huiRgihtIcon.png" alt="" />';
            ui += '</div>';
            g_diagDepartNo = ksData[i]["DepartID"];
            g_diagDepartName = ksData[i]["DepartName"];
        }
        else {
            ui += '<div  data-DepartName="' + ksData[i]["DepartName"] + '"  data-DepartID="' + ksData[i]["DepartID"] + '" >';
            ui += '<span  class="widKS" title="' + zhxmData[i]["zhxmmc"] + '">' + zhxmData[i]["zhxmmc"] + '</span>';
            ui += '<span style="display:none">' + zhxmData[i]["zhxmbh"] + '</span>';
            ui += '<img src="Image/huiRgihtIcon.png" alt="" />';
            ui += '</div>';
        }
    }

    $("#InitAddDiagUiKsDiv").html(ui);
}

//添加诊断页面中间诊断数据
function InitAddDiagUiDiag(data) {
    $("#InitAddDiagUiDiagTable").text("");
    if (IsEmpty(data) == true) {
        return;
    }
    var zhxmbh = $("#InitAddDiagUiKsDiv .active span:nth-child(2)").html();
    var ui = "";
    for (var i = 0; i < data.length; ++i) {
        if ($.inArray(data[i]['SuID'], g_sugArr) != -1) {
            continue;
        }
        ui += '<tr data-zhxmbh=' + zhxmbh + ' data-SuId=' + data[i]['SuID'] + '> <td class="oneTd text-l">';
        ui += data[i]['DepartName'];
        ui += '</td> <td class="twoTd">'
        ui += data[i]['SuID'];
        ui += '</td> <td class="lastTd text-l">'
        ui += data[i]['SUName'].replace(/</g, "&lt;").replace(/>/g, "&gt;");
        ui += '</td>'
        ui += '<td style="display:none" class="hiddenType">';
        ui += data[i]['DepartID'];
        ui += '</td>'
        ui += '</tr>'
    }

    $("#InitAddDiagUiDiagTable").html(ui);
    $("#InitAddDiagUiDiagTable tr:odd").css("background", "#E9F2F9");

    $("#tjzd_ks").html(data[0]['DepartName']).attr("data-id", data[0]['DepartID']);
    $("#sltTJKS").html("");
}

function TJXMSearch(obj) {
    var searchStr = $(obj).val();
    GetFCTJXMList(searchStr);
}

/**
 * 根据项目名称获取可以复查的项目
 * @param {any} SearchStr 检索条件（项目名称、拼音简码、五笔简码）
 * @param {any} XB 性别
 */
function GetFCTJXMList(SearchStr) {
    if (g_tjbh == "" | g_tjcs == "") {
        return false;
    }
    $(".tjDatalist").html('');
    $.ajax({
        type: "post",
        url: "InformationAudit.ashx",
        data: {
            "dataType": "GetFCTJXMList",
            "TJBH": g_tjbh,
            "TJCS": g_tjcs,
            "SearchStr": SearchStr,
            "XB": g_xb
        },
        dataType: "json",
        async: false,
        success: function (data) {
            if (data['RetCode'] == "1") {
                if (data.RetData != null) {
                    var list = data.RetData;
                    var _html = '';
                    for (var i = 0; i < list.length; i++) {
                        _html += '<li data-id="' + list[i].BH + '">' + list[i].MC + '</li>';
                    }
                    $(".tjDatalist").html(_html);
                }
            }
            else {
                showMsgModal(data['RetMsg'], "根据项目名称获取可以复查的项目-异常提示");
            }
        },
        error: function (XMLHttpRequest, textStatus, errorThrown) {
            showMsgModal("状态：" + textStatus + "<br/>出错提示：" + errorThrown, "根据项目名称获取可以复查的项目-出错提示");
        }
    });
}

/**获取用户复查项目信息 */
function GetUserFCInfoModel() {
    if (g_tjbh == "" | g_tjcs == "") {
        return false;
    }
    g_fcUpdateFlag = "0";
    //获取复查项目 
    $.ajax({
        type: "post",
        url: "InformationAudit.ashx",
        data: {
            "dataType": "GetUserFCInfoModel",
            "TJBH": g_tjbh,
            "TJCS": g_tjcs
        },
        dataType: "json",
        async: false,
        success: function (data) {
            if (data['RetCode'] == "1") {
                $(".fcDatalist").html('');
                var ZHXMList = data.RetData.ZHXMList;
                if (ZHXMList != null && ZHXMList.length > 0) {
                    for (var i = 0; i < ZHXMList.length; i++) {
                        var ZHXMBH = ZHXMList[i].ZHXMBH;
                        var _html = '<li data-id="' + ZHXMList[i].ZHXMBH + '">' + ZHXMList[i].ZHXM + '</li>';
                        $(".fcDatalist").append(_html);

                        //从“体检项目”移除已选的复查项目
                        $(".tjDatalist li").each(function () {
                            var dataId = $(this).attr("data-id");
                            if (dataId == ZHXMBH) {
                                $(this).remove();
                            }
                        });
                    }
                }
                $("#FCRQ").val(data.RetData.FCRQ);
                $("#FCYSText").attr("data-id", data.RetData.FCYS);
                var FCYSName = "";
                FCYSName = data.RetData.FCYSName;
                FCYSName = FCYSName == null ? "" : FCYSName;
                $("#FCYSText").text(FCYSName);
                $("#ZYSX").val(data.RetData.ZYSX);//注意事项
                $("#FCJY").val(data.RetData.FCJY);//复查建议

                //绑定旧值
                $("#FCRQ").attr("data-old", data.RetData.FCRQ);
                $("#FCYSText").attr("data-old", data.RetData.FCYS);
                $("#ZYSX").attr("data-old", data.RetData.ZYSX);
                $("#FCJY").attr("data-old", data.RetData.FCJY);
            }
            else {
                showMsgModal(data['RetMsg'], "职业健康档案评价-获取复查信息异常提示");
            }
        },
        error: function (XMLHttpRequest, textStatus, errorThrown) {
            showMsgModal("状态：" + textStatus + "<br/>出错提示：" + errorThrown, "职业健康档案评价-获取复查信息出错提示");
        }
    });
}

/**判断诊断证明书是否显示 */
function IsShowZDZMS() {
    $.ajax({
        type: "post",
        url: "InformationAudit.ashx",
        data: {
            "dataType": "IsShowZDZMS"
        },
        dataType: "json",
        async: false,
        success: function (data) {
            if (data = "1") {
                $(".tarNav li").eq(4).css("display", "block");
            } else {
                $(".tarNav li").eq(4).css("display", "none");
            }
        },
        error: function (XMLHttpRequest, textStatus, errorThrown) {
            showMsgModal("状态：" + textStatus + "<br/>出错提示：" + errorThrown, "是否显示诊断证明书-出错提示");
        }
    });
}

//自定义滚动条
zdiScroll()
function zdiScroll() {
    $("#scrollDivBox").scroll(function () {
        var left = $("#scrollDivBox").scrollLeft();

        $("#LCJLDBHeadTab").scrollLeft(left)
        $("#LCJLDBTab").scrollLeft(left)
    })
}


//历次结论对比
function GetLCJLDBList() {
    if (g_tjbh == "" | g_tjcs == "") {
        lc.layMsg("请先选择人员");
        return false;
    }
    //获取历次结论对比
    $.ajax({
        type: "post",
        url: "InformationAudit.ashx",
        data: {
            "dataType": "GetLCJLDBList",
            "TJBH": g_tjbh,
            "TJCS": g_tjcs
        },
        dataType: "json",
        async: false,
        success: function (data) {
            if (data['RetCode'] == "1") {
                var list = data.RetData;
                //start
                var leng = list.length
                //生成表头col宽度 
                var str1 = ""
                for (var n = 0; n < list.length + 1; n++) {
                    str1 += '<col width="200" />'

                }
                $("#LCJLDBTab_colgroup").html(str1)
                $("#LCJLDBHeadTab_colgroup").html(str1)
                //动态赋值自定义滚动条
                var nums = leng * 200 + 270;
                $("#scrollDiv").css("width", nums + "px")

                //end

                $("#LCJLDBHeadTab table thead").html('');
                $("#LCJLDBTab .daBox").html('');
                var _htmlHead = '';
                var _html = '';

                _htmlHead += '<tr>';
                _htmlHead += '<th >检查项目</th>';
                if (list != null && list.length > 0) {
                    for (var i = list.length - 1; i >= 0; i--) {
                        _htmlHead += '<th>第' + list[i].TJCSTXT + '次体检 ' + list[i].PJRQTXT + '</th>';
                    }
                }
                _htmlHead += '</tr>';

                _html += '<tr style="background: rgb(255, 255, 255);">';
                _html += '<td class="text-center">检查结果</td>';
                if (list != null && list.length > 0) {
                    for (var i = list.length - 1; i >= 0; i--) {
                        _html += '<td class="text-left">' + list[i].JCJGTXT + '</td>';
                    }
                }
                _html += '</tr>';

                _html += '<tr style="background: rgb(255, 255, 255);">';
                _html += '<td  class="text-center">诊断结论</td>';
                if (list != null && list.length > 0) {
                    for (var i = list.length - 1; i >= 0; i--) {
                        _html += '<td class="text-left">' + list[i].ZDJLTXT + '</td>';
                    }
                }
                _html += '</tr>';

                _html += '<tr style="background: rgb(255, 255, 255);">';
                _html += '<td class="text-center">处理意见</td>';
                if (list != null && list.length > 0) {
                    for (var i = list.length - 1; i >= 0; i--) {
                        _html += '<td class="text-left">' + list[i].CLJYTXT + '</td>';
                    }
                }
                _html += '</tr>';

                _html += '<tr style="background: rgb(255, 255, 255);">';
                _html += '<td class="text-center">检查医生</td>';
                if (list != null && list.length > 0) {
                    for (var i = list.length - 1; i >= 0; i--) {
                        _html += '<td class="text-left">' + (list[i].PJYSTXT == null ? "" : list[i].PJYSTXT) + '</td>';
                    }
                }
                _html += '</tr>';

                $("#LCJLDBHeadTab table thead").html(_htmlHead);
                $("#LCJLDBTab .daBox").html(_html);
                setTableBg();
                lc.openModal("#LCDNModal");
            }
            else {
                showMsgModal(data['RetMsg'], "职业健康档案评价-获取历次结论对比-异常提示");
            }
        },
        error: function (XMLHttpRequest, textStatus, errorThrown) {
            showMsgModal("状态：" + textStatus + "<br/>出错提示：" + errorThrown, "职业健康档案评价-获取历次结论对比-出错提示");
        }
    });
}

//明细结果
function GetMXJG_XMList() {
    if (g_tjbh == "" | g_tjcs == "") {
        lc.layMsg("请先选择人员");
        return false;
    }
    $.ajax({
        type: "post",
        url: "InformationAudit.ashx",
        data: {
            "dataType": "GetMXJG_XMList",
            "TJBH": g_tjbh,
            "TJCS": g_tjcs
        },
        dataType: "json",
        async: false,
        success: function (data) {
            if (data['RetCode'] == "1") {
                $("#MXJGModal .itemLeft .ulClick").html('');
                $("#MXJGModal .itemRight").html('');
                var list = data.RetData;
                if (list != null && list.length > 0) {

                    //左侧项目读取
                    var leftHtml = '';
                    var rightHtml = '';
                    for (var i = 0; i < list.length; i++) {
                        //默认第一个绑定选中状态
                        leftHtml += '<li index=' + i + ' class="' + (i == 0 ? "lihover" : "") + '">';
                        leftHtml += '<div class="flet widthSa" title="' + list[i].MC + '"><span class="flet condWid">' + list[i].MC + '</span>';
                        if (list[i].ISOVER == "2") {
                            leftHtml += '<span style="color: red;">(拒检)</span>';
                        } else if (list[i].ISOVER != "1") {
                            leftHtml += '<span style="color: red;">(未检)</span>';
                        }
                        leftHtml += '</div><img src="Image/xialaRight.png" class=" " style="margin:10px 10px 0px 0px"/></li>';

                        //右侧布局 

                        rightHtml += '<div class="tableContent" style="display:none;" >';
                        var JCJYLX = list[i].JCJYLX;//0检验 1一般 2功能
                        var JYSitType = list[i].JYSitType;//检验情况类型（1显示 检查部位 检查所见；2显示列表）
                        switch (JCJYLX) {
                            case "0"://检验
                                var JYList = list[i].JYList;
                                rightHtml += '<div class="JYList">';
                                rightHtml += LoadJYTableHtml(JYList);
                                rightHtml += '</div>';
                                break;
                            case "1"://一般
                                var YBList = list[i].YBList;
                                rightHtml += '<div class="YBList">';
                                rightHtml += LoadYBZHXMTableHtml(YBList);
                                rightHtml += '</div>';
                                break;
                            case "2"://功能
                                if (JYSitType == "1") {
                                    //显示 检查部位 检查所见
                                    var GNModel = list[i].GNModel;
                                    rightHtml += '<div class="GNModel">';
                                    //【1894】20231011 CJS 增加传参组合项目编号和图片标记
                                    rightHtml += GetGNModelHtml(GNModel, list[i].BH, list[i].HavePicture);
                                    rightHtml += '</div>';
                                } else {
                                    //显示列表
                                    var GNList = list[i].GNList;
                                    rightHtml += '<div class="GNList">';
                                    rightHtml += GetGNListTableHtml(GNList);
                                    rightHtml += '</div>';
                                }
                                break;
                        }

                        rightHtml += '<div class="mgTop10">';
                        rightHtml += '<p class="Hei">' + (list[i].ZDJL == null ? "" : list[i].ZDJL) + '</p>';
                        rightHtml += '</div>';

                        rightHtml += '<div class="overflow foItem">';
                        rightHtml += '<div class="flet foItem1"><span>检查医生：</span><span>' + list[i].JCYS + '</span></div>';
                        rightHtml += '<div class="flet foItem2"><span>检查日期：</span><span>' + list[i].JCRQ + '</span></div>';
                        rightHtml += ' <div class="fRig foItem3"><span>操作员：</span><span>' + list[i].CZY + '</span></div>';
                        rightHtml += '</div>';
                        rightHtml += '</div>';
                    }
                    $("#MXJGModal .itemLeft .ulClick").html(leftHtml);
                    //默认显示右侧的第一个
                    $("#MXJGModal .itemRight").html(rightHtml);
                    $("#MXJGModal .itemRight .tableContent").eq(0).css("display", "block");

                    //【1894】20231011 CJS 加载完数据，增加阅片按钮事件
                    $(document).on("click", ".yuepianBtn", function () {
                        $("#yuepian").show();
                        ReadingPicture(this);
                    })

                }
                setTableBg();
                lc.openModal("#MXJGModal");
            }
            else {
                showMsgModal(data['RetMsg'], "职业健康档案评价-获取明细结果-异常提示");
            }
        },
        error: function (XMLHttpRequest, textStatus, errorThrown) {
            showMsgModal("状态：" + textStatus + "<br/>出错提示：" + errorThrown, "职业健康档案评价-明细结果-出错提示");
        }
    });
}

//【1894】20231011 CJS 阅片
function ReadingPicture(btnEvent) {
    var projectId = $(btnEvent).attr("data-id");

    $.ajax({
        url: "../../PhyExaManagement/OverallReview/OverallReview.ashx",
        dataType: "json",
        type: "post",
        data: {
            "dataType": "ReadingPicture",
            "TJBH": g_tjbh,
            "TJCS": g_tjcs,
            "ProjectID": projectId
        },
        success: function (data) {
            if (data != null) {
                if (data.RetCode == 1) {
                    var picHtml = "";
                    for (var i = 0; i < data.Path.length; i++) {
                        picHtml += "<img src=\"" + data.Path[i] + "\" alt=\"\" />";
                    }
                    $("#yuepian .imgBox").html(picHtml);
                }
            }
            else {
                showMsgModal("程序错误！");
            }
        },
        error: function (e) {
            showMsgModal("图片文件丢失，请重新上传。");
        }
    });
}
function previewImg() {
    $("#yuepian").hide();
    $("#yuepianImgBox").hide();

    $(document).on("click", "#yuepian .modalHeader img", function () {
        $("#yuepian").hide();
    })
    $(document).on("click", "#yuepian .imgBox img", function () {
        $("#yuepianImgBox").show();
        var src = $(this).attr("src");
        var cloneDom = $("<img src=" + src + " class='rotateChild'>")
        $("#yuepianImgBox .rotateImg").html("");
        $("#yuepianImgBox .rotateImg").append(cloneDom);
        chaojiBig();
        lc.flexCenter("#yuepianImgBox .imgDiv");
        isRotateImgBig();
        $("#yuepianImgBox").attr("data-imgIndex", $(this).index());
    })
    ///////////////////////////////////////////////////////////////
    var abs = 0;
    //旋转
    $("#yuepianImgBox .imgDiv .rotateBtn").click(function () {
        abs++;
        var animateDeg = abs * 90;
        $("#yuepianImgBox .imgDiv .rotateImg .rotateChild").rotate({
            angle: animateDeg
        });
        lc.flexCenter("#yuepianImgBox .imgDiv");
        isRotateImgBig();
    })
    //    上一张
    $("#yuepianImgBox .imgDiv .toLeftBtn").click(function () {
        abs = 0;
        var imgIndex = parseInt($("#yuepianImgBox").attr("data-imgIndex"));
        imgIndex = imgIndex == 0 ? imgIndex = $("#yuepian .imgBox img").length - 1 : imgIndex - 1;
        $("#yuepianImgBox").attr("data-imgIndex", imgIndex);
        var src = $($("#yuepian .imgBox img")[imgIndex]).attr("src");
        var cloneDom = $("<img src=" + src + " class='rotateChild'>")
        $("#yuepianImgBox .rotateImg").html("");
        $("#yuepianImgBox .rotateImg").append(cloneDom);
        lc.flexCenter("#yuepianImgBox .imgDiv");
        isRotateImgBig();
    })
    //    下一张
    $("#yuepianImgBox .imgDiv .toRightBtn").click(function () {
        abs = 0;
        var imgIndex = parseInt($("#yuepianImgBox").attr("data-imgIndex"));
        imgIndex = imgIndex == $("#yuepian .imgBox img").length - 1 ? imgIndex = 0 : imgIndex + 1;
        $("#yuepianImgBox").attr("data-imgIndex", imgIndex);
        var src = $($("#yuepian .imgBox img")[imgIndex]).attr("src");
        var cloneDom = $("<img src=" + src + " class='rotateChild'>");
        $("#yuepianImgBox .rotateImg").html("");
        $("#yuepianImgBox .rotateImg").append(cloneDom);
        lc.flexCenter("#yuepianImgBox .imgDiv");
        isRotateImgBig();
    })
    //    关闭图片预览
    $(document).on("click", "#yuepianImgBox ", function (event) {
        if (event.target == $(this)[0]) {
            abs = 0;
            $("#yuepianImgBox").hide();

        }
    })
    $(document).on("click", "#yuepianImgBox .toCloseBtn", function (event) {
        if (event.target == $(this)[0]) {
            abs = 0;
            $("#yuepianImgBox").hide();

        }
    })
}
previewImg();
function isRotateImgBig() {
    var imgWidth = $(".rotateChild")[0].clientWidth;
    var imgHeight = $(".rotateChild")[0].clientHeight;
    var windowWidth = window.screen.width;
    var windowHeight = window.screen.height;
    if (imgWidth > windowWidth) {
        $("#yuepianImgBox .imgDiv").css({ left: "0px", top: "0px" })
    }
}
function chaojiBig() {
    var imgWidth = $(".rotateChild")[0].clientWidth;
    if (imgWidth > 1500) {
        $(".rotateChild").css("width", "1024px");
    } else {
        $(".rotateChild").css("width", "auto");
    }
}
//【1894】20231011 CJS 阅片 End


/**
 * 加载检验Table
 * TJXMMC 体检项目名称
 * DW 单位
 * TJJG 体检结果
 * CKZ 参考值
 * Tip 提示
 * @param {any} JYList 数据源
 */
function LoadJYTableHtml(JYList) {
    var _html = '';
    _html += '<div class="HeaTable">';
    _html += '<table table-layout="table" style="border:1px solid #169BD4">';
    _html += '<thead>';
    _html += '<tr>';
    _html += '<td style="width:20%">体检明细项目</td>';
    _html += '<td style="width:22%">结果</td>';
    _html += '<td style="width:8%">单位</td>';
    _html += '<td style="width:14%">参考值</td>';
    _html += '<td style="width:8%">提示</td>';
    _html += '</tr>';
    _html += '</thead>';
    _html += '</table>';
    _html += '</div>';

    _html += '<div class="mxjgModaltabel">';
    _html += '<table table-layout="table" style="caption-side: top;" class="zyMainTable ">';
    _html += '<thead class="daBox">';
    if (JYList != null && JYList.length > 0) {
        for (var i = 0; i < JYList.length; i++) {
            _html += '<tr>';
            _html += '<td style="width: 20%" class="text-left">' + JYList[i].TJXMMC + '</td>';
            if (JYList[i].SFYX == "1") {
                _html += '<td style="width: 22%" class="text-left red">' + JYList[i].TJJG + '</td>';
            } else {
                _html += '<td style="width: 22%" class="text-left">' + JYList[i].TJJG + '</td>';
            }
            _html += '<td style="width: 8%">' + JYList[i].DW + '</td>';
            _html += '<td style="width: 14%" class="text-left">' + JYList[i].CKZ + '</td>';
            if (JYList[i].SFYX == "1") {
                _html += '<td style="width: 8%" class="text-center red">' + JYList[i].Tip + '</td>';
            } else {
                _html += '<td style="width: 8%" class="text-center">' + JYList[i].Tip + '</td>';
            }
            _html += '</tr>';
        }
    }
    _html += '</thead>';
    _html += '</table>';
    _html += '</div>';
    return _html;
}


/**
 * 加载一般组合项目Table
 * TJXMMC 体检项目名称
 * DW 单位
 * TJJG 体检结果 
 * @param {any} YBList 数据源
 */
function LoadYBZHXMTableHtml(YBList) {
    var _html = '';
    _html += '<div class="HeaTable">';
    _html += '<table table-layout="table" style="border:1px solid #169BD4">';
    _html += '<thead>';
    _html += '<tr>';
    _html += '<td style="width:20%">体检明细项目</td>';
    _html += '<td style="width:8%">单位</td>';
    _html += '<td style="width:28%">结果</td>';
    _html += '</tr>';
    _html += '</thead>';
    _html += '</table>';
    _html += '</div>';

    _html += '<div class="mxjgModaltabel">';
    _html += '<table table-layout="table" style="caption-side: top;" class="zyMainTable">';
    _html += '<thead class="daBox">';
    if (YBList != null && YBList.length > 0) {
        for (var i = 0; i < YBList.length; i++) {
            _html += '<tr>';
            _html += '<td style="width: 20%" class="text-left">' + YBList[i].TJXMMC + '</td>';
            _html += '<td style="width: 8%">' + YBList[i].DW + '</td>';
            if (YBList[i].SFYX == "1") {
                _html += '<td style="width: 22%" class="text-left red">' + YBList[i].TJJG + '</td>';
            }
            else {
                _html += '<td style="width: 28%" class="text-left">' + YBList[i].TJJG + '</td>';
            }
            _html += '</tr>';
        }
    }
    _html += '</thead>';
    _html += '</table>';
    _html += '</div>';
    return _html;
}

/**
 * 加载功能科 检查部位 检查所见
 * @param {any} GNModel
 */
//【1894】20231011 CJS 增加组合项目编号及图片标记
function GetGNModelHtml(GNModel,ProJectID,HavePicture) {
    var JCBW = "";//检查部位
    var JCSJ = ""; //检查所见
    if (GNModel != null) {
        JCBW = GNModel.JCBW == null ? "" : GNModel.JCBW;
        JCSJ = GNModel.JCSJ == null ? "" : GNModel.JCSJ;
    }
    //alert(HavePicture)
    var _html = '';
    //【1894】20231010 CJS 增加阅片按钮
    if (HavePicture == 1) {
        _html += '<p class="" style="font-weight:bold"><span style="float:left">检查部位：</span><button class="seachBtn bg-blue text-c fr btn yuepianBtn" style="margin-right:18px;height:26px !important;line-height:26px !important;" data-id="' + ProJectID + '">阅片</button></p>';
    }
    else {
        _html += '<p class="" style="font-weight:bold">检查部位：</p>';
    }

    _html += '<div>';
    //【1894】20231018 CJS 针对有阅片的项目变更样式
    _html += '<input type="text" name="name" disabled value="' + JCBW + '" class="' + (HavePicture == 1 ? "checkBw_Pic" : "checkBw") + '" />';
    _html += '</div>';
    _html += '<p class="tit">检查所见：</p>';
    _html += '<div>';
    _html += '<textarea style="resize:none" disabled class="checkSeen">' + JCSJ + '</textarea>';
    _html += '</div>';
    return _html;
}


/**
 * 加载功能科table
 * TJXMMC 体检项目名称
 * DW 单位
 * TJJG 体检结果
 * CKZ 参考值
 * Tip 提示
 * @param {any} GNList
 */
function GetGNListTableHtml(GNList) {
    var _html = '';
    _html += '<div class="HeaTable">';
    _html += '<table table-layout="table" style="border:1px solid #169BD4">';
    _html += '<thead>';
    _html += '<tr>';
    _html += '<td style="width:20%">体检明细项目</td>';
    _html += '<td style="width:22%">结果</td>';
    _html += '<td style="width:8%">单位</td>';
    _html += '<td style="width:14%">参考值</td>';
    _html += '<td style="width:8%">提示</td>';
    _html += '</tr>';
    _html += '</thead>';
    _html += '</table>';
    _html += '</div>';

    _html += '<div class="mxjgModaltabel">';
    _html += '<table table-layout="table" style="caption-side: top;" class="zyMainTable">';
    _html += '<thead class="daBox">';
    if (GNList != null && GNList.length > 0) {
        for (var i = 0; i < GNList.length; i++) {
            _html += '<tr>';
            _html += '<td style="width: 20%" class="text-left">' + GNList[i].TJXMMC + '</td>';
            if (GNList[i].SFYX == "1") {
                _html += '<td style="width: 22%" class="text-left red">' + GNList[i].TJJG + '</td>';
            }
            else {
                _html += '<td style="width: 22%" class="text-left">' + GNList[i].TJJG + '</td>';
            }
            _html += '<td style="width: 8%">' + GNList[i].DW + '</td>';
            _html += '<td style="width: 14%" class="text-left">' + GNList[i].CKZ + '</td>';
            if (GNList[i].SFYX == "1") {
                _html += '<td style="width: 8%" class="text-center red">' + GNList[i].Tip + '</td>';
            } else {
                _html += '<td style="width: 8%" class="text-center">' + GNList[i].Tip + '</td>';
            }
            _html += '</tr>';
        }
    }
    _html += '</thead>';
    _html += '</table>';
    _html += '</div>';
    return _html;
}


//未检项目(未检项目)
function GetWJXMList() {
    if (g_tjbh == "" | g_tjcs == "") {
        lc.layMsg("请先选择人员");
        return false;
    }
    $.ajax({
        type: "post",
        url: "InformationAudit.ashx",
        data: {
            "dataType": "GetWJXMList",
            "TJBH": g_tjbh,
            "TJCS": g_tjcs
        },
        dataType: "json",
        async: false,
        success: function (data) {
            if (data['RetCode'] == "1") {
                var list = data.RetData;
                var _html = '';
                $("#WJXMTable .daBox").html('');
                if (list != null && list.length > 0) {
                    for (var i = 0; i < list.length; i++) {
                        _html += '<tr><td style = "width: 50%" class="text-left">' + list[i].XMMC + '</td>';
                        _html += '<td style = "width: 50%" class="text-left"> 第' + list[i].TJCS + '次体检 ' + list[i].YDTJRQ + '</td > ';
                        _html += '</tr>';
                    }
                }
                $("#WJXMTable .daBox").html(_html);
                setTableBg();
                lc.openModal("#WCModal");
            }
            else {
                showMsgModal(data['RetMsg'], "职业健康档案评价-获取未检项目-异常提示");
            }
        },
        error: function (XMLHttpRequest, textStatus, errorThrown) {
            showMsgModal("状态：" + textStatus + "<br/>出错提示：" + errorThrown, "职业健康档案评价-获取未检项目-出错提示");
        }
    });
}

//得到字符串含有某个字符的个数(aStr原字符串 aChar计算次数的字符串)
function getStrCount(aStr, aChar) {
    var regex = new RegExp(aChar, 'g'); // 使用g表示整个字符串都要匹配
    var result = aStr.match(regex);
    var count = !result ? 0 : result.length;
    return count;
}

/**
 * 评价操作
 * @param {any} actionType  0只保存数据，不执行评价修改状态；1保存数据，执行评价修改状态
 */
function submitpj(actionType) {
    actionType = actionType == undefined ? "0" : actionType;
    actionType = actionType == "" ? "0" : actionType;
    //评价医生
    var PJYS = $("#PJYSText").attr("data-id");
    //汇总医生//hurm 20250829
    var HZYS = $("#HZYSText").attr("data-id");
    //评价日期
    var PJRQ = $("#PJSJ").val();
    //综述
    var ZS = $("#InspectionResults2").val();
    //诊断结论
    var ZDJL = $("#DiagnosisConclusion").val();
    //处理意见
    var CLYJ = $("#HandlingOpinions").val();

    var savePJInfo = {
        TJBH: g_tjbh,
        TJCS: g_tjcs,
        PJYS: PJYS,
        HZYS: HZYS,
        PJRQ: PJRQ,
        ZS: ZS,
        ZDJL: ZDJL,
        CLYJ: CLYJ,
        ActionType: actionType
    };
    $.ajax({
        type: "post",
        url: "InformationAudit.ashx",
        data: {
            "dataType": "SavePJInfo",
            "saveInfo": JSON.stringify(savePJInfo)
        },
        dataType: "json",
        async: false,
        success: function (data) {
            //评价成功
            if (actionType == "0") {
                lc.layMsg("保存成功");
            } else {
                lc.layMsg("评价完成");
                GetZYJKDA_ZYPJModel(0);
                g_sumover = "1";
                $("#sumoverImage").attr("src", "Image/statTop4.png");
            }
            //设置按钮状态
            SetButtonStyle_InputStatus();
        },
        error: function (XMLHttpRequest, textStatus, errorThrown) {
            showMsgModal("状态：" + textStatus + "<br/>出错提示：" + errorThrown, "评价完成-出错提示");
        }
    });
}

/**获取诊断证明书 */
function GetZDZMS() {
    $.ajax({
        type: "post",
        url: "InformationAudit.ashx",
        data: {
            "dataType": "GetZDZMSModel",
            "TJBH": g_tjbh,
            "TJCS": g_tjcs
        },
        dataType: "json",
        async: false,
        success: function (data) {
            if (data['RetCode'] == "1") {
                var returnData = data.RetData;
                if (returnData != null && returnData != "") {
                    //文件号
                    $("#WJH").val(returnData.WJH);
                    //职业接触史
                    var ZYJCS = returnData.ZYJCS;
                    $("#ZYJCS").val(ZYJCS);
                    if (ZYJCS != null && ZYJCS != "") {
                        $(".zyjcsNum").text(ZYJCS.length);
                    }

                    //临床表现
                    var LCBX = returnData.LCBX;
                    $("#LCBX").val(LCBX);
                    if (LCBX != null && LCBX != "") {
                        $(".lcbxNum").text(LCBX.length);
                    }

                    //实验室检查结果
                    var XYSJCJG = returnData.XYSJCJG;
                    $("#XYSJCJG").val(returnData.XYSJCJG);
                    if (XYSJCJG != null && XYSJCJG != "") {
                        $(".syjcjgNum").text(XYSJCJG.length);
                    }


                    //诊断依据 ZDBZ ZDBZ2 ZDBZ3
                    //绑定三个下拉框 
                    $("#ZDYJ1Text").html(returnData.ZDBZMC);
                    $("#ZDYJ1Text").attr("data-id", returnData.ZDBZ);
                    $("#ZDYJ2Text").html(returnData.ZDBZ2MC);
                    $("#ZDYJ2Text").attr("data-id", returnData.ZDBZ2);
                    $("#ZDYJ3Text").html(returnData.ZDBZ3MC);
                    $("#ZDYJ3Text").attr("data-id", returnData.ZDBZ3);


                    $("#WJH").attr("data-old", returnData.WJH);
                    $("#ZYJCS2").val(returnData.ZYJCS);
                    $("#LCBX2").val(returnData.LCBX);
                    $("#XYSJCJG2").val(returnData.XYSJCJG);

                    $("#ZDYJ1Text").attr("data-old", returnData.ZDBZ);
                    $("#ZDYJ2Text").attr("data-old", returnData.ZDBZ2);
                    $("#ZDYJ3Text").attr("data-old", returnData.ZDBZ3);
                }
            } else {
                showMsgModal(data['RetMsg'], "职业健康档案评价-获取诊断证明书-异常提示");
            }
        },
        error: function (XMLHttpRequest, textStatus, errorThrown) {
            showMsgModal("状态：" + textStatus + "<br/>出错提示：" + errorThrown, "获取诊断证明书-出错提示");
        }
    });
}

//快捷搜索诊断
function SearchDiag(searchEvent) {
    var matchStr = $(searchEvent).val();
    $.ajax({
        type: "post",
        url: "InformationAudit.ashx",
        data: {
            //【1893】20230916 CJS 给职业病评价页面添加诊断功能回滚1892版本
            "dataType": "FindDiag_Old",
            //"dataType": "FindDiag",
            "tjbh": g_tjbh,
            "tjcs": g_tjcs,
            "departID": g_diagDepartNo,
            "matchStr": matchStr
        },
        dataType: "json",
        async: false,
        success: function (data) {
            InitAddDiagUiDiag(data['RetData']);
        },
        error: function (XMLHttpRequest, textStatus, errorThrown) {
            showMsgModal("状态：" + textStatus + "<br/>出错提示：" + errorThrown);
        }
    });
}

/**设置按钮状态（能否点击的样式状态） */
function SetButtonStyle_InputStatus() {
    //g_auditStatus 1已审核 0未审核
    //g_sumover 0未检 1已评价 2在检 3待评价

    //--未审核
    //可以操作 基本信息 症状
    //不可以操作 职业评价、复查、诊断证明书

    //--已审核
    //不可以操作 基本信息 症状
    //未评价
    //可以操作  职业评价、复查、诊断证明书
    //已评价
    //不可以操作 职业评价、复查、诊断证明书
    //可以操作 取消评价

    //已评价 不能撤销审核

    $(".liciJL").removeClass("bg-disable");//历次结论对比
    $(".mxjg").removeClass("bg-disable");//明细结果
    $(".wcBtn").removeClass("bg-disable");//未检项目
    if (g_sumover == "1") {
        //已评价
        //基本信息
        $("#ShenHe").addClass("bg-disable");//审核 
        $("#ShenHe").attr("AuditStatus", "1");
        $("#ShenHe").text("撤销审核");
        $("#AddYHYS").addClass("bg-disable");//添加有害因素
        $(".ZYS .zyBtn").addClass("bg-disable");//添加职业史
        $(".BaseInfoSaveBtn").addClass("bg-disable");//基本信息保存   
        $("#ZGL_N").attr("disabled", true);
        $("#ZGL_Y").attr("disabled", true);
        $("#JHGL_N").attr("disabled", true);
        $("#JHGL_Y").attr("disabled", true);
        $("#GH").attr("disabled", true);//工号
        $("#LXFS").attr("disabled", true);//手机号码
        $("#ZDRQ").attr("disabled", true);
        $("#ZDDW").attr("disabled", true);
        $("#JWS").attr("disabled", true);
        $("#QT").attr("disabled", true);
        $("#GZText").addClass("disabled");//工种
        $("#CJText").addClass("disabled");//车间
        $("#JBMCText").addClass("disabled");//急慢性职业病史
        $("#TBRQ").attr("disabled", true);//填表日期
        $("#JHRQ").attr("disabled", true);//开始接害日期 liteng 20250213
        //烟酒史
        $("#XYSL").attr("disabled", true);
        $("#XYNL").attr("disabled", true);
        $("#XYYS").attr("disabled", true); //20240627 hjt
        $("#YJSL").attr("disabled", true);
        $("#YJSJ").attr("disabled", true);
        $("#YJYF").attr("disabled", true); //20240627 hjt
        $("#ZZDesc").attr("disabled", true);
        $("#JCRQ").attr("disabled", true);

        //月经史、生育史
        $("#CCNL").attr("disabled", true);
        $("#JQ").attr("disabled", true);
        $("#ZQ").attr("disabled", true);
        $("#TJNL").attr("disabled", true);

        $("#XYZN").attr("disabled", true);
        $("#LCCS").attr("disabled", true);
        $("#ZCCS").attr("disabled", true);
        $("#SCCS").attr("disabled", true);
        $("#YCTC").attr("disabled", true);


        //症状
        $(".MakeDesc").addClass("bg-disable");//生成描述
        $(".ZZInfoSaveBtn").addClass("bg-disable");//症状信息保存
        $("#ZZDesc").attr("disabled", true);

        //职业评价
        $(".TBSX").addClass("bg-disable");//同步顺序
        $(".CFZD").addClass("bg-disable");//拆分诊断
        $(".HBZD").addClass("bg-disable");//合并诊断
        $(".TJZD").addClass("bg-disable");//添加诊断 
        $(".TJJY").addClass("bg-disable");//添加建议  //2024年6月26日  dengsp
        $("#XZJL").addClass("bg-disable");//选择结论
        $("#MakeMBJB").addClass("bg-disable");//生成目标疾病
        $("#SavePJ").addClass("bg-disable");//评价完成
        $("#QXPJ").removeClass("bg-disable");//取消评价
        $(".BGYL").removeClass("bg-disable");//报告预览 
        $("#DiagnosisConclusion").attr("disabled", true);
        $("#HandlingOpinions").attr("disabled", true);


        //复查
        $(".fcTarBar .BoxContent_center .c1").addClass("bg-disable");//复查添加
        $(".fcTarBar .BoxContent_center .c2").addClass("bg-disable");//复查删除
        $(".SaveFC").addClass("bg-disable");//复查保存 
        $("#ZYSX").attr("disabled", true);
        $("#FCJY").attr("disabled", true);
        $("#FCRQ").attr("disabled", true);
        $("#FCYSText").addClass("disabled");//复查医生

        //诊断证明书
        $(".ZDZMSInfoSaveBtn").addClass("bg-disable");
        $("#WJH").attr("disabled", true);
        $("#ZYJCS").attr("disabled", true);
        $("#LCBX").attr("disabled", true);
        $("#XYSJCJG").attr("disabled", true);

    }
    else {
        //未评价
        if (g_auditStatus == "0") {
            //未审核 
            $("#ShenHe").attr("AuditStatus", "0");
            $("#ShenHe").text("审核");
            $("#ShenHe").removeClass("bg-disable");//审核

            //职业病有害因素放开团体限制guojunjie at 20240604
            //if (g_IsTJ == "1") {
            //    //团检不能操作添加
            //    $("#AddYHYS").addClass("bg-disable");//添加有害因素
            //} else {
            //    $("#AddYHYS").removeClass("bg-disable");//添加有害因素
            //}
            $("#AddYHYS").removeClass("bg-disable");//添加有害因素

            //基本信息
            $("#ShenHe").removeClass("bg-disable");//审核  
            $(".ZYS .zyBtn").removeClass("bg-disable");//添加职业史
            $(".BaseInfoSaveBtn").removeClass("bg-disable");//基本信息保存   
            $("#ZGL_N").attr("disabled", false);
            $("#ZGL_Y").attr("disabled", false);
            $("#JHGL_N").attr("disabled", false);
            $("#JHGL_Y").attr("disabled", false);
            $("#GH").attr("disabled", false);//工号
            $("#LXFS").attr("disabled", false);//手机号码
            $("#ZDRQ").attr("disabled", false);
            $("#ZDDW").attr("disabled", false);
            $("#JWS").attr("disabled", false);
            $("#QT").attr("disabled", false);
            //烟酒史
            var SFXY = $(".JJS .smokeTimeTitle").find("span.lcRadioTrue").attr("data-value");
            if (SFXY != "0") {
                $("#XYSL").attr("disabled", false);
                $("#XYNL").attr("disabled", false);
                $("#XYYS").attr("disabled", false); //20240627 hjt
            }
            var SFYJ = $(".JJS .drinkTimeTitle").find("span.lcRadioTrue").attr("data-value");
            if (SFYJ != 0) {
                $("#YJSL").attr("disabled", false);
                $("#YJSJ").attr("disabled", false);
                $("#YJYF").attr("disabled", false);  //20240627 hjt
            }
            $("#ZZDesc").attr("disabled", false);
            $("#JCRQ").attr("disabled", false);
            $("#GZText").removeClass("disabled");//工种
            $("#CJText").removeClass("disabled");//车间
            $("#JBMCText").removeClass("disabled");//急慢性职业病史
            $("#TBRQ").attr("disabled", false);//填表日期
            $("#JHRQ").attr("disabled", false);//开始接害日期 liteng 20250213
            if (g_sex == "0") {
                //月经史、生育史
                $("#CCNL").attr("disabled", false);
                $("#JQ").attr("disabled", false);
                $("#ZQ").attr("disabled", false);
                $("#TJNL").attr("disabled", false);

                $("#XYZN").attr("disabled", false);
                $("#LCCS").attr("disabled", false);
                $("#ZCCS").attr("disabled", false);
                $("#SCCS").attr("disabled", false);
                $("#YCTC").attr("disabled", false);
            } else {
                //月经史、生育史
                $("#CCNL").attr("disabled", true);
                $("#JQ").attr("disabled", true);
                $("#ZQ").attr("disabled", true);
                $("#TJNL").attr("disabled", true);

                $("#XYZN").attr("disabled", true);
                $("#LCCS").attr("disabled", true);
                $("#ZCCS").attr("disabled", true);
                $("#SCCS").attr("disabled", true);
                $("#YCTC").attr("disabled", true);
            }

            //症状
            $(".MakeDesc").removeClass("bg-disable");//生成描述
            $(".ZZInfoSaveBtn").removeClass("bg-disable");//症状信息保存
            $("#ZZDesc").attr("disabled", false);

            //职业评价
            $(".TBSX").addClass("bg-disable");//同步顺序
            $(".CFZD").addClass("bg-disable");//拆分诊断
            $(".HBZD").addClass("bg-disable");//合并诊断
            $(".TJZD").addClass("bg-disable");//添加诊断 
            $(".TJJY").addClass("bg-disable");//添加建议  //2024年6月26日  dengsp
            $("#XZJL").addClass("bg-disable");//选择结论 
            $("#MakeMBJB").addClass("bg-disable");//生成目标疾病
            $("#SavePJ").addClass("bg-disable");//评价完成
            $("#QXPJ").addClass("bg-disable");//取消评价
            $(".BGYL").addClass("bg-disable");//报告预览 
            $("#DiagnosisConclusion").attr("disabled", true);
            $("#HandlingOpinions").attr("disabled", true);

            //复查
            $(".fcTarBar .BoxContent_center .c1").addClass("bg-disable");//复查添加
            $(".fcTarBar .BoxContent_center .c2").addClass("bg-disable");//复查删除
            $(".SaveFC").addClass("bg-disable");//复查保存 
            $("#ZYSX").attr("disabled", true);
            $("#FCJY").attr("disabled", true);
            $("#FCRQ").attr("disabled", true);
            $("#FCYSText").addClass("disabled");//复查医生

            //诊断证明书
            $(".ZDZMSInfoSaveBtn").addClass("bg-disable");
            $("#WJH").attr("disabled", true);
            $("#ZYJCS").attr("disabled", true);
            $("#LCBX").attr("disabled", true);
            $("#XYSJCJG").attr("disabled", true);

        }
        else {
            //已审核
            //基本信息
            $("#ShenHe").removeClass("bg-disable");//审核 
            $("#ShenHe").attr("AuditStatus", "1");
            $("#ShenHe").text("撤销审核");
            $("#AddYHYS").addClass("bg-disable");//添加有害因素
            $(".ZYS .zyBtn").addClass("bg-disable");//添加职业史
            $(".BaseInfoSaveBtn").addClass("bg-disable");//基本信息保存   
            $("#ZGL_N").attr("disabled", true);
            $("#ZGL_Y").attr("disabled", true);
            $("#JHGL_N").attr("disabled", true);
            $("#JHGL_Y").attr("disabled", true);
            $("#GH").attr("disabled", true);//工号
            $("#LXFS").attr("disabled", true);//手机号码
            $("#ZDRQ").attr("disabled", true);
            $("#ZDDW").attr("disabled", true);
            $("#JWS").attr("disabled", true);
            $("#QT").attr("disabled", true);

            $("#GZText").addClass("disabled");//工种
            $("#CJText").addClass("disabled");//车间
            $("#JBMCText").addClass("disabled");//急慢性职业病史
            $("#TBRQ").attr("disabled", true);//填表日期
            $("#JHRQ").attr("disabled", true);//开始接害日期 liteng 20250213
            //烟酒史
            $("#XYSL").attr("disabled", true);
            $("#XYNL").attr("disabled", true);
            $("#XYYS").attr("disabled", true); //20240627 hjt
            $("#YJSL").attr("disabled", true);
            $("#YJSJ").attr("disabled", true);
            $("#YJYF").attr("disabled", true); //20240627 hjt
            $("#ZZDesc").attr("disabled", true);
            $("#JCRQ").attr("disabled", true);

            //月经史、生育史
            $("#CCNL").attr("disabled", true);
            $("#JQ").attr("disabled", true);
            $("#ZQ").attr("disabled", true);
            $("#TJNL").attr("disabled", true);

            $("#XYZN").attr("disabled", true);
            $("#LCCS").attr("disabled", true);
            $("#ZCCS").attr("disabled", true);
            $("#SCCS").attr("disabled", true);
            $("#YCTC").attr("disabled", true);


            //症状
            $(".MakeDesc").addClass("bg-disable");//生成描述
            $(".ZZInfoSaveBtn").addClass("bg-disable");//症状信息保存
            $("#ZZDesc").attr("disabled", true);

            //职业评价
            $(".TBSX").removeClass("bg-disable");//同步顺序
            $(".CFZD").removeClass("bg-disable");//拆分诊断
            $(".HBZD").removeClass("bg-disable");//合并诊断
            $(".TJZD").removeClass("bg-disable");//添加诊断 
            $(".TJJY").addClass("bg-disable");//添加建议  //2024年6月26日  dengsp
            $("#XZJL").removeClass("bg-disable");//选择结论 
            $("#MakeMBJB").removeClass("bg-disable");//生成目标疾病
            $("#SavePJ").removeClass("bg-disable");//评价完成
            $("#QXPJ").addClass("bg-disable");//取消评价
            $(".BGYL").addClass("bg-disable");//报告预览 
            $("#DiagnosisConclusion").attr("disabled", false);
            $("#HandlingOpinions").attr("disabled", false);

            //复查
            $(".fcTarBar .BoxContent_center .c1").removeClass("bg-disable");//复查添加
            $(".fcTarBar .BoxContent_center .c2").removeClass("bg-disable");//复查删除
            $(".SaveFC").removeClass("bg-disable");//复查保存 
            $("#ZYSX").attr("disabled", false);
            $("#FCJY").attr("disabled", false);
            $("#FCRQ").attr("disabled", false);
            $("#FCYSText").removeClass("disabled");//复查医生

            //诊断证明书
            $(".ZDZMSInfoSaveBtn").removeClass("bg-disable");
            $("#WJH").attr("disabled", false);
            $("#ZYJCS").attr("disabled", false);
            $("#LCBX").attr("disabled", false);
            $("#XYSJCJG").attr("disabled", false);
        }
    }
}

/**初始化状态 */
function ResetButtonStatus() {
    //g_auditStatus 1已审核 0未审核
    //g_sumover 1已评价 0未评价 

    $(".liciJL").addClass("bg-disable");//历次结论对比
    $(".mxjg").addClass("bg-disable");//明细结果
    $(".wcBtn").addClass("bg-disable");//未检项目

    $(".BaseInfoSaveBtn").addClass("bg-disable");//基本信息保存 
    $("#AddYHYS").addClass("bg-disable");//添加有害因素
    $(".ZYS .zyBtn").addClass("bg-disable");//添加职业史
    $(".ZZInfoSaveBtn").addClass("bg-disable");//症状信息保存
    $(".MakeDesc").addClass("bg-disable");//生成描述
    $("#ShenHe").addClass("bg-disable");//审核

    //职业评价
    $(".TBSX").addClass("bg-disable");//同步顺序
    $(".CFZD").addClass("bg-disable");//拆分诊断
    $(".HBZD").addClass("bg-disable");//合并诊断
    $(".TJZD").addClass("bg-disable");//添加诊断 
    $(".TJJY").addClass("bg-disable");//添加建议  //2024年6月26日  dengsp
    $("#XZJL").addClass("bg-disable");//选择结论 
    $("#MakeMBJB").addClass("bg-disable");//生成目标疾病
    $("#SavePJ").addClass("bg-disable");//评价完成
    $("#QXPJ").addClass("bg-disable");//取消评价
    $(".BGYL").addClass("bg-disable");//报告预览

    //复查
    $(".fcTarBar .BoxContent_center .c1").addClass("bg-disable");//添加
    $(".fcTarBar .BoxContent_center .c2").addClass("bg-disable");//删除
    $(".SaveFC").addClass("bg-disable");//保存

    //诊断证明书
    $(".ZDZMSInfoSaveBtn").addClass("bg-disable");

    //复查
    $(".fcTarBar .BoxContent_center .c1").addClass("bg-disable");//添加
    $(".fcTarBar .BoxContent_center .c2").addClass("bg-disable");//删除
    $(".SaveFC").addClass("bg-disable");//保存

}

//windsurf syf 20260610 患者签名
var g_evPatientSignBase64 = ""; //当前签名base64数据

function EVShowPatientSignModal() {
    if (!g_tjbh) {
        showMsgModal("请先选择一名体检人员！");
        return;
    }
    g_evPatientSignBase64 = "";
    $("#evPatientSignImage").attr("src", "").hide();
    $("#evPatientSignPlaceholder").show();
    $("#evPatientSignSaveBtn").addClass("hide");
    $("#evPatientStartSignBtn").text("开始签名");
    $("#evPatientSignStatus").text("请点击\"开始签名\"启动签名设备");
    $("#evPatientSignModal").removeClass("hide");
}

function EVClosePatientSignModal() {
    g_evPatientSignBase64 = "";
    if (sign.isConnectWS) {
        sign.endSign(function (res) { });
    }
    $("#evPatientSignModal").addClass("hide");
}

function EVStartPatientSign() {
    $("#evPatientSignStatus").text("正在连接签名设备...");
    $("#evPatientStartSignBtn").text("连接中...");
    if (sign.isConnectWS) {
        _evDoStartSign();
    } else {
        sign.connectWebSocket(function (connected) {
            if (connected) {
                _evDoStartSign();
            } else {
                $("#evPatientSignStatus").text("签名设备连接失败，请检查汉王签名服务是否已启动");
                $("#evPatientStartSignBtn").text("重试连接");
            }
        });
    }
}

function _evDoStartSign() {
    $("#evPatientSignStatus").text("正在启动签名设备，请稍候...");
    sign.reSetSignParam();
    sign.startSign(function (res) {
        if (res.msgID == 0) {
            $("#evPatientSignStatus").text("请在签名板上签名，完成后按签名板确认按钮...");
            $("#evPatientStartSignBtn").text("开始签名");
            sign.getSign(function (signRes) {
                if (signRes && signRes.msgID == 0 && signRes.message) {
                    g_evPatientSignBase64 = signRes.message;
                    $("#evPatientSignImage").attr("src", g_evPatientSignBase64).show();
                    $("#evPatientSignPlaceholder").hide();
                    $("#evPatientSignSaveBtn").removeClass("hide");
                    $("#evPatientSignStatus").text("签名获取成功！请点击\"保存签名\"");
                } else {
                    $("#evPatientSignStatus").text("签名获取失败，请重新尝试");
                }
            });
        } else {
            $("#evPatientSignStatus").text("签名设备启动失败，请重新尝试");
            $("#evPatientStartSignBtn").text("开始签名");
        }
    });
}

function EVDoSavePatientSign() {
    if (!g_evPatientSignBase64) {
        showMsgModal("请先完成签名！");
        return;
    }
    $.ajax({
        url: "InformationAudit.ashx",
        type: "post",
        dataType: "json",
        data: {
            "dataType": "SavePatientSign",
            "TJBH": g_tjbh,
            "TJCS": g_tjcs,
            "SignBase64": g_evPatientSignBase64
        },
        success: function (data) {
            if (data.RetCode == 1) {
                showMsgModal("患者签名保存成功！");
                EVClosePatientSignModal();
            } else {
                showMsgModal("保存失败：" + data.RetMsg);
            }
        },
        error: function () {
            showMsgModal("保存签名时发生网络错误");
        }
    });
}



/**初始化“基本信息”页面（清空页面值的绑定） */
function ResetBasePage() {
    $("#PicPath").attr("src", "Image/headerNull.jpg");
    $("#name").text("");
    $("#tjbh").text("体检编号：");
    $("#unitName").text("单位：");
    $("#SetMealName").text("体检套餐：");
    $("#tjcs").text("体检次数：0次");
    $("#gender").text("性别：");
    $("#age").text("年龄：");
    $("#tjlx").text("体检类型：");

    $(".JBXX_SearchStr").attr("_tjbh", "");
    $(".JBXX_SearchStr").attr("_tjcs", "");
    $("#yhys").text("有害因素：");
    $("#yhys").attr("yhysBH", "");
    $("#XM").val("");
    $("#Age").val("");
    $("#ZGL_N").val("");
    $("#ZGL_Y").val("");
    $("#CSNYR").val("");
    $("#XB").val("");
    $("#TBRQ").val("");
    $("#JHRQ").val("");//开始接害日期 liteng 20250213
    $("#JHGL_N").val("");
    $("#JHGL_Y").val("");
    $("#GZText").text("");
    $("#GZText").attr("data-id", "");
    $("#DWMC").val("");
    $("#LXFS").val("");
    $("#TJLBText").text("");
    $("#TJLBText").attr("data-id", "");
    $("#CJText").text("");
    $("#CJText").attr("data-id", "");
    $("#GH").val("");
    $("#YHYSBox").html("");

    $("#AddYHYS").attr("yhysBH", "");
    $("#AddYHYS").attr("yhysName", "");
    $("#AddYHYS").attr("data-id", "");
    $("#XZJL").attr("yhys-id", "");
    $("#xzjlBox .Search").attr("yhys-id", "");
    $("#ZyS .daBox").html('');
    $("#JBMCText").text("");
    $("#JBMCText").attr("data-id", "");
    $("#ZDRQ").val("");
    $(".SFQY .span").removeClass("lcRadioTrue").addClass("lcRadioFalse");
    $("#ZDDW").val("");
    $("#JWS").val("");
    $(".numjwbs").html("0");
    $("#QT").val("");
    $(".numqtbs").html("0");
    $("#CCNL").val("");
    $("#JQ").val("");
    $("#ZQ").val("");
    $("#TJNL").val("");
    $("#XYZN").val("");
    $("#LCCS").val("");
    $("#ZCCS").val("");
    $("#SCCS").val("");
    $("#YCTC").val("");
    $(".JJS .smokeTimeTitle span").removeClass("lcRadioTrue").addClass("lcRadioFalse");
    $("#XYSL").val("");
    $("#XYNL").val("");
    $("#XYSL").prop("disabled", true);
    $("#XYNL").attr("disabled", true);
    $(".JJS .drinkTimeTitle span").removeClass("lcRadioTrue").addClass("lcRadioFalse");
    $("#YJSL").val("");
    $("#YJSJ").val("");
    $("#YJSL").prop("disabled", true);
    $("#YJSJ").prop("disabled", true);
    //20240627 hjt
    $("#XYYS").val("");
    $("#XYYS").attr("disabled", true);
    $("#YJYF").val("");
    $("#YJYF").attr("disabled", true);
}

/**初始化“症状”页面（清空页面值的绑定） */
function ResetZZPage() {
    $("#tableContentZZ").html("");
    $("#ZZDesc").val("");
    $("#JCYSText").attr("data-id", "");
    $("#JCYSText").text("");
    $("#JCRQ").val("");
    $("#JCRQ").attr("data-old", "");
    g_zzUpateFlag = "0";
}

/**初始化“职业评价”页面（清空页面值的绑定） */
function ResetPJPage() {
    $("#InspectionResults1").html("");
    $("#InspectionResults2").val("");
    $("#InspectionResults3").val("");
    $("#digRemind").html("");
    $("#zdjyResult span").removeClass("lcCheckBoxTrue").addClass("lcCheckBoxFalse");
    $("#ZDJYTableContent table tbody").html("");
    $("#XZJL").attr("yhys-id", "");
    $("#DiagnosisConclusion").val("");
    $("#DiagnosisConclusion2").val("");
    $("#HandlingOpinions").val("");
    $("#PJYSText").attr("data-id", "");
    $("#PJYSText").text("");
    $("#HZYSText").attr("data-id", "");//汇总医生//hurm 20250829
    $("#HZYSText").text("");
    $("#PJSJ").val("");
}

/**初始化“复查”页面（清空页面值的绑定） */
function ResetFCPage() {
    $("#fcTarBar .tjDatalist").html("");
    $("#fcTarBar .fcDatalist").html("");
    $("#FCRQ").val("");
    $("#FCYSText").attr("data-id", "");
    $("#FCYSText").text("");
    g_fcUpdateFlag = "0";
}

/**初始化“诊断证明书”页面（清空页面值的绑定） */
function ResetZDZMSPage() {
    $("#WJH").val("");
    $("#ZYJCS").val("");
    $(".zyjcsNum").text("0");
    $("#LCBX").val("");
    $(".lcbxNum").text("0");
    $("#XYSJCJG").val("");
    $(".syjcjgNum").text("0");
    $("#ZDYJ1Text").attr("data-id", "");
    $("#ZDYJ1Text").text("");
    $("#ZDYJ2Text").attr("data-id", "");
    $("#ZDYJ2Text").text("");
    $("#ZDYJ3Text").attr("data-id", "");
    $("#ZDYJ3Text").text("");
}


//报告预览  add by cw 2021.06.07  职业健康检查表预览
function ReportPreview() {
    if (g_tjbh.length <= 0 || g_tjcs <= 0) {
        showMsgModal("请先选择人员！");
        return;
    }
    //未审核 不能操作
    if (g_auditStatus == "0") {
        return false;
    }
    //已评价不能操作 
    if (g_sumover == "0") {
        return false;
    }

    lc.showSmallLoading();
    $.ajax({
        url: "InformationAudit.ashx",
        dataType: "json",
        type: "post",
        data: {
            "dataType": "ReportPreviewWrod",
            "tjbh": g_tjbh,
            "tjcs": g_tjcs,
            "templateName": 12
        },
        success: function (data) {
            lc.hideSmallLoading();
            if (data != null) {

                if (data.RetCode != null && data.RetCode == "0") {
                    showMsgModal(data.RetMsg);
                    return;
                }
                try {
                    var fileName = data.fileName;
                    var result = document.getElementById("print_word").SaveFileToLocalhost(fileName, "C:\\ReportScratchFile");
                    g_filename = fileName;
                    document.getElementById("print_word").PreviewWord(result);
                } catch (e) {
                    if (e.message.toString().indexOf("不支持") >= 0) {
                        showMsgModal("插件版本太低，请更新插件！");
                    }
                    else if (e.message.toString().indexOf("正由另一进程使用") >= 0) {
                        //showMsgModal("请先关闭已打开的预览文件！");
                        lc.askPop({
                            //关闭询问框 lc.closeAskPop
                            content: "【" + g_filename + "】" + "报告已经打开，请先关闭后重新点击生成！", //必填
                            btn: ['确认'], //默认值单个按钮确认
                            success: function () {
                                lc.closeAskPop();
                            },
                            fail: function () {
                                lc.closeAskPop();
                            }
                        });
                    }
                    else {
                        showMsgModal(e.message.toString());
                    }
                }
            }
        }
    });
}

//图标点击事件
function sechICO(seachIcon, url, postData) {
    $(seachIcon).click(function () {
        dataSeach(url, postData)
    })
}


/**绑定旧数据（用于判断数据是否修改） */
function BindOldBaseInfoData(BaseInfo) {
    //开始接害日期 liteng 20250213
    var JHRQ = BaseInfo.JHRQ;
    JHRQ = JHRQ == null ? "" : JHRQ;
    $("#JHRQ").attr("data-old", JHRQ);

    $("#divHideClose").html("0");
    var TBRQ = BaseInfo.TBRQ;
    TBRQ = TBRQ == null ? "" : TBRQ;
    $("#TBRQ").attr("data-old", TBRQ);

    var LXFS = BaseInfo.LXFS;
    LXFS = LXFS == null ? "" : LXFS;
    $("#LXFS").attr("data-old", LXFS);

    var GH = BaseInfo.GH;
    GH = GH == null ? "" : GH;
    $("#GH").attr("data-old", GH);

    var ZGL = BaseInfo.ZGL;
    ZGL = ZGL == null ? "" : ZGL;
    var ZGL_N = "";
    var ZGL_Y = "";
    if (ZGL != "") {
        ZGL_N = ZGL.split(',')[0];
        ZGL_Y = ZGL.split(',')[1];
    }
    $("#ZGL_N").attr("data-old", ZGL_N);
    $("#ZGL_Y").attr("data-old", ZGL_Y);

    var JSGL = BaseInfo.JSGL;
    JSGL = JSGL == null ? "" : JSGL;
    var JSGL_N = "";
    var JSGL_Y = "";
    if (JSGL != "") {
        JSGL_N = JSGL.split(',')[0];
        JSGL_Y = JSGL.split(',')[1];
    }
    $("#JHGL_N").attr("data-old", JSGL_N);
    $("#JHGL_Y").attr("data-old", JSGL_Y);

    var CJBH = $("#CJText").attr("data-id");
    $("#CJText").attr("data-old", CJBH);

    var GZBH = $("#GZText").attr("data-id");
    $("#GZText").attr("data-old", GZBH);

    var yhysBH = $("#AddYHYS").attr("yhysBH");
    $("#AddYHYS").attr("data-old", yhysBH);

    //职业史(职业史没有操作修改0  有修改1)
    $(".ZYS .zyBtn").attr("updateflag", "0");

    var JBMCBH = $("#JBMCText").attr("data-id");
    $("#JBMCText").attr("data-old", JBMCBH);

    var ZDRQ = BaseInfo.ZDRQ;
    ZDRQ = ZDRQ == null ? "" : ZDRQ;
    $("#ZDRQ").attr("data-old", ZDRQ);

    var SFQY = $(".SFQY span.lcRadioTrue").attr("data-value"); //-1表示为空 0表示否 1表示是
    SFQY = SFQY == undefined ? "" : SFQY;
    SFQY = SFQY == null ? "" : SFQY;
    SFQY = SFQY == "" ? "-1" : SFQY;
    $("#SFQY2").val(SFQY);

    var ZDDW = BaseInfo.ZDDW;
    ZDDW = ZDDW == null ? "" : ZDDW;
    $("#ZDDW").attr("data-old", ZDDW);

    var JWS = BaseInfo.JWS;
    JWS = JWS == null ? "" : JWS;
    $("#JWS").attr("data-old", JWS);

    var QT = BaseInfo.QT;
    QT = QT == null ? "" : QT;
    $("#QT").attr("data-old", QT);

    //烟酒史
    var SFXY = BaseInfo.SFXY;
    SFXY = SFXY == undefined ? "" : SFXY;
    SFXY = SFXY == null ? "" : SFXY;
    $("#SFXY_check").val(SFXY);
    $("#XYSL_check").val(BaseInfo.XYSL);
    $("#XYNL_check").val(BaseInfo.XYNL);
    $("#XYYS_check").val(BaseInfo.XYYS); //20240627 hjt

    var SFYJ = BaseInfo.SFYJ;
    SFYJ = SFYJ == undefined ? "" : SFYJ;
    SFYJ = SFYJ == null ? "" : SFYJ;
    $("#SFYJ_check").val(SFYJ);
    $("#YJSL_check").val(BaseInfo.YJSL);
    $("#YJSJ_check").val(BaseInfo.YJSJ);
    $("#YJYF_check").val(BaseInfo.XYYS); //20240627 hjt

}

/**判断“基本信息”是否有值修改 返回0表示没有修改 返回1表示已修改 */
function CheckBaseInfoPageIsUpdate() {
    var TBRQ1 = $("#TBRQ").attr("data-old");
    TBRQ1 = TBRQ1 == undefined ? "" : TBRQ1;
    TBRQ1 = TBRQ1 == null ? "" : TBRQ1;
    var TBRQ2 = $("#TBRQ").val();
    TBRQ2 = TBRQ2 == undefined ? "" : TBRQ2;
    TBRQ2 = TBRQ2 == null ? "" : TBRQ2;
    if (TBRQ1 != TBRQ2) {
        return "1";
    }
    //hurm 20250829屏蔽
    ////开始接害日期 liteng 20250213
    //var JHRQ1 = $("#JHRQ").attr("data-old");
    //JHRQ1 = JHRQ1 == undefined ? "" : JHRQ1;
    //JHRQ1 = JHRQ1 == null ? "" : JHRQ1;
    //var JHRQ2 = $("#JHRQ").val();
    //JHRQ2 = JHRQ2 == undefined ? "" : JHRQ2;
    //JHRQ2 = JHRQ2 == null ? "" : JHRQ2;
    //if (JHRQ1 != JHRQ2) {
    //    return "1";
    //}
    var LXFS1 = $("#LXFS").attr("data-old");
    LXFS1 = LXFS1 == undefined ? "" : LXFS1;
    LXFS1 = LXFS1 == null ? "" : LXFS1;
    var LXFS2 = $("#LXFS").val();
    LXFS2 = LXFS2 == undefined ? "" : LXFS2;
    LXFS2 = LXFS2 == null ? "" : LXFS2;
    if (LXFS1 != LXFS2) {
        return "1";
    }
    var GH1 = $("#GH").attr("data-old");
    GH1 = GH1 == undefined ? "" : GH1;
    GH1 = GH1 == null ? "" : GH1;
    var GH2 = $("#GH").val();
    GH2 = GH2 == undefined ? "" : GH2;
    GH2 = GH2 == null ? "" : GH2;
    if (GH1 != GH2) {
        return "1";
    }

    var ZGL_N1 = $("#ZGL_N").attr("data-old");
    ZGL_N1 = ZGL_N1 == undefined ? "" : ZGL_N1;
    ZGL_N1 = ZGL_N1 == null ? "" : ZGL_N1;
    var ZGL_N2 = $("#ZGL_N").val();
    ZGL_N2 = ZGL_N2 == undefined ? "" : ZGL_N2;
    ZGL_N2 = ZGL_N2 == null ? "" : ZGL_N2;
    if (ZGL_N1 != ZGL_N2) {
        return "1";
    }

    var ZGL_Y1 = $("#ZGL_Y").attr("data-old");
    ZGL_Y1 = ZGL_Y1 == undefined ? "" : ZGL_Y1;
    ZGL_Y1 = ZGL_Y1 == null ? "" : ZGL_Y1;
    var ZGL_Y2 = $("#ZGL_Y").val();
    ZGL_Y2 = ZGL_Y2 == undefined ? "" : ZGL_Y2;
    ZGL_Y2 = ZGL_Y2 == null ? "" : ZGL_Y2;
    if (ZGL_Y1 != ZGL_Y2) {
        return "1";
    }

    var JHGL_N1 = $("#JHGL_N").attr("data-old");
    JHGL_N1 = JHGL_N1 == undefined ? "" : JHGL_N1;
    JHGL_N1 = JHGL_N1 == null ? "" : JHGL_N1;
    var JHGL_N2 = $("#JHGL_N").val();
    JHGL_N2 = JHGL_N2 == undefined ? "" : JHGL_N2;
    JHGL_N2 = JHGL_N2 == null ? "" : JHGL_N2;
    if (JHGL_N1 != JHGL_N2) {
        return "1";
    }

    var JHGL_Y1 = $("#JHGL_Y").attr("data-old");
    JHGL_Y1 = JHGL_Y1 == undefined ? "" : JHGL_Y1;
    JHGL_Y1 = JHGL_Y1 == null ? "" : JHGL_Y1;
    var JHGL_Y2 = $("#JHGL_Y").val();
    JHGL_Y2 = JHGL_Y2 == undefined ? "" : JHGL_Y2;
    JHGL_Y2 = JHGL_Y2 == null ? "" : JHGL_Y2;
    if (JHGL_Y1 != JHGL_Y2) {
        return "1";
    }

    var CJBH1 = $("#CJText").attr("data-old");
    CJBH1 = CJBH1 == undefined ? "" : CJBH1;
    CJBH1 = CJBH1 == null ? "" : CJBH1;
    var CJBH2 = $("#CJText").attr("data-id");
    CJBH2 = CJBH2 == undefined ? "" : CJBH2;
    CJBH2 = CJBH2 == null ? "" : CJBH2;
    if (CJBH1 != CJBH2) {
        return "1";
    }
    var GZBH1 = $("#GZText").attr("data-old");
    GZBH1 = GZBH1 == undefined ? "" : GZBH1;
    GZBH1 = GZBH1 == null ? "" : GZBH1;
    var GZBH2 = $("#GZText").attr("data-id");
    GZBH2 = GZBH2 == undefined ? "" : GZBH2;
    GZBH2 = GZBH2 == null ? "" : GZBH2;
    if (GZBH1 != GZBH2) {
        return "1";
    }

    var yhysBH1 = $("#AddYHYS").attr("yhysBH");
    yhysBH1 = yhysBH1 == undefined ? "" : yhysBH1;
    yhysBH1 = yhysBH1 == null ? "" : yhysBH1;
    var yhysBH2 = $("#AddYHYS").attr("data-old");
    yhysBH2 = yhysBH2 == undefined ? "" : yhysBH2;
    yhysBH2 = yhysBH2 == null ? "" : yhysBH2;
    if (yhysBH1 != yhysBH2) {
        return "1";
    }

    var ZYSUpdateFlag = $(".ZYS .zyBtn").attr("updateflag");
    if (ZYSUpdateFlag == "1") {
        return "1";
    }

    var JBMCBH1 = $("#JBMCText").attr("data-id");
    JBMCBH1 = JBMCBH1 == undefined ? "" : JBMCBH1;
    JBMCBH1 = JBMCBH1 == null ? "" : JBMCBH1;
    var JBMCBH2 = $("#JBMCText").attr("data-old");
    JBMCBH2 = JBMCBH2 == undefined ? "" : JBMCBH2;
    JBMCBH2 = JBMCBH2 == null ? "" : JBMCBH2;
    if (JBMCBH1 != JBMCBH2) {
        return "1";
    }

    var ZDRQ1 = $("#ZDRQ").attr("data-old");
    ZDRQ1 = ZDRQ1 == undefined ? "" : ZDRQ1;
    ZDRQ1 = ZDRQ1 == null ? "" : ZDRQ1;
    var ZDRQ2 = $("#ZDRQ").val();
    ZDRQ2 = ZDRQ2 == undefined ? "" : ZDRQ2;
    ZDRQ2 = ZDRQ2 == null ? "" : ZDRQ2;
    if (ZDRQ1 != ZDRQ2) {
        return "1";
    }


    var SFQY = $(".SFQY span.lcRadioTrue").attr("data-value"); //-1表示为空 0表示否 1表示是
    SFQY = SFQY == undefined ? "" : SFQY;
    SFQY = SFQY == null ? "" : SFQY;
    SFQY = SFQY == "" ? "-1" : SFQY;
    var SFQY2 = $("#SFQY2").val();
    SFQY2 = SFQY2 == "" ? "-1" : SFQY2;
    if (SFQY != SFQY2) {
        return "1";
    }

    var ZDDW1 = $("#ZDDW").attr("data-old");
    ZDDW1 = ZDDW1 == undefined ? "" : ZDDW1;
    ZDDW1 = ZDDW1 == null ? "" : ZDDW1;
    var ZDDW2 = $("#ZDDW").val();
    ZDDW2 = ZDDW2 == undefined ? "" : ZDDW2;
    ZDDW2 = ZDDW2 == null ? "" : ZDDW2;
    if (ZDDW1 != ZDDW2) {
        return "1";
    }

    var JWS1 = $("#JWS").attr("data-old");
    JWS1 = JWS1 == undefined ? "" : JWS1;
    JWS1 = JWS1 == null ? "" : JWS1;
    var JWS2 = $("#JWS").val();
    JWS2 = JWS2 == undefined ? "" : JWS2;
    JWS2 = JWS2 == null ? "" : JWS2;
    if (JWS1 != JWS2) {
        return "1";
    }

    var QT1 = $("#QT").attr("data-old");
    QT1 = QT1 == undefined ? "" : QT1;
    QT1 = QT1 == null ? "" : QT1;
    var QT2 = $("#QT").val();
    QT2 = QT2 == undefined ? "" : QT2;
    QT2 = QT2 == null ? "" : QT2;
    if (QT1 != QT2) {
        return "1";
    }


    //烟酒史
    var SFXY1 = $("#SFXY_check").val();
    SFXY1 = SFXY1 == "" ? "" : SFXY1;
    var XYSL1 = $("#XYSL_check").val();
    var XYNL1 = $("#XYNL_check").val();
    var XYYS1 = $("#XYYS_check").val(); //20240628 hjt

    var SFYJ1 = $("#SFYJ_check").val();
    SFYJ1 = SFYJ1 == "" ? "" : SFYJ1;
    var YJSL1 = $("#YJSL_check").val();
    var YJSJ1 = $("#YJSJ_check").val();
    var TJYF1 = $("#YJYF_check").val();  //20240628 hjt

    //烟酒史
    var SFXY = "";//是否吸烟
    var XYSL = "";//日吸烟数
    var XYNL = "";//烟龄
    var XYYS = "";//烟龄（月份） 20240627 hjt
    SFXY = $(".JJS .smokeTimeTitle").find("span.lcRadioTrue").attr("data-value");
    SFXY = SFXY == undefined ? "" : SFXY;
    if (SFXY != "") {
        XYSL = $("#XYSL").val();
        XYNL = $("#XYNL").val();
        XYYS = $("#XYYS").val(); // 20240627 hjt
    }

    var SFYJ = "-1";//是否饮酒
    var YJSL = "";//日饮酒量
    var YJSJ = "";//酒龄
    var YJYF = "";//酒龄（月份）  20240627 hjt
    SFYJ = $(".JJS .drinkTimeTitle").find("span.lcRadioTrue").attr("data-value");
    SFYJ = SFYJ == undefined ? "" : SFYJ;
    if (SFYJ != "") {
        YJSL = $("#YJSL").val();
        YJSJ = $("#YJSJ").val();
        YJYF = $("#YJYF").val(); // 20240627 hjt 
    }
    
    if (SFXY != SFXY1 | XYSL != XYSL1 | XYNL != XYNL1 | XYYS != XYYS1) { // 20240627 hjt
        return "1";
    }

    if (SFYJ != SFYJ1 | YJSL != YJSL1 | YJSJ != YJSJ1 | YJYF != TJYF1) { // 20240627 hjt
        return "1";
    }
    return "0";
}

/** 判断“症状”是否有值修改 返回0表示没有修改 返回1表示已修改 */
function CheckZZPageIsUpdate() {
    //症状页面是否有交互操作，操作了表示有修改页面
    if (g_zzUpateFlag == "1") {
        return "1";
    }
    //检查医生 
    var JCYSID1 = $("#JCYSText").attr("data-id");
    JCYSID1 = JCYSID1 == undefined ? "" : JCYSID1;
    JCYSID1 = JCYSID1 == null ? "" : JCYSID1;
    var JCYSID2 = $("#JCYSText").attr("data-old");
    JCYSID2 = JCYSID2 == undefined ? "" : JCYSID2;
    JCYSID2 = JCYSID2 == null ? "" : JCYSID2;
    if (JCYSID1 != JCYSID2) {
        return "1";
    }

    var JCRQ1 = $("#JCRQ").val();
    JCRQ1 = JCRQ1 == undefined ? "" : JCRQ1;
    JCRQ1 = JCRQ1 == null ? "" : JCRQ1;
    var JCRQ2 = $("#JCRQ").attr("data-old");
    JCRQ2 = JCRQ2 == undefined ? "" : JCRQ2;
    JCRQ2 = JCRQ2 == null ? "" : JCRQ2;
    if (JCRQ1 != JCRQ2) {
        return "1";
    }

    var ZZDesc1 = $("#ZZDesc").val();
    var ZZDesc2 = $("#ZZDesc2").val();

    ZZDesc1 = ZZDesc1.replace(/<br\s*\/?>/gi, "\r\n");
    ZZDesc1 = ZZDesc1.replace(/&lt;/gi, "<");
    ZZDesc1 = ZZDesc1.replace(/&gt;/gi, ">");

    ZZDesc2 = ZZDesc2.replace(/<br\s*\/?>/gi, "\r\n");
    ZZDesc2 = ZZDesc2.replace(/&lt;/gi, "<");
    ZZDesc2 = ZZDesc2.replace(/&gt;/gi, ">");

    if (ZZDesc1 != ZZDesc2) {
        return "1";
    }
    return "0";
}

/** 判断“职业评价”是否有值修改 返回0表示没有修改 返回1表示已修改 */
function CheckZYPJPageIsUpdate() {
    var InspectionResults2 = $("#InspectionResults2").val();
    InspectionResults2 = InspectionResults2 == null ? "" : InspectionResults2;
    InspectionResults2 = InspectionResults2 == undefined ? "" : InspectionResults2;

    var InspectionResults3 = $("#InspectionResults3").val();
    InspectionResults3 = InspectionResults3 == null ? "" : InspectionResults3;
    InspectionResults3 = InspectionResults3 == undefined ? "" : InspectionResults3;

    if (InspectionResults2 != InspectionResults3) {
        return "1";
    }

    var DiagnosisConclusion = $("#DiagnosisConclusion").val();
    DiagnosisConclusion = DiagnosisConclusion == null ? "" : DiagnosisConclusion;
    DiagnosisConclusion = DiagnosisConclusion == undefined ? "" : DiagnosisConclusion;
    var DiagnosisConclusion2 = $("#DiagnosisConclusion2").val();
    DiagnosisConclusion2 = DiagnosisConclusion2 == null ? "" : DiagnosisConclusion2;
    DiagnosisConclusion2 = DiagnosisConclusion2 == undefined ? "" : DiagnosisConclusion2;

    if (DiagnosisConclusion != DiagnosisConclusion2) {
        return "1";
    }

    var HandlingOpinions = $("#HandlingOpinions").val();
    HandlingOpinions = HandlingOpinions == null ? "" : HandlingOpinions;
    HandlingOpinions = HandlingOpinions == undefined ? "" : HandlingOpinions;
    var HandlingOpinions2 = $("#HandlingOpinions2").val();
    HandlingOpinions2 = HandlingOpinions2 == null ? "" : HandlingOpinions2;
    HandlingOpinions2 = HandlingOpinions2 == undefined ? "" : HandlingOpinions2;

    if (HandlingOpinions != HandlingOpinions2) {
        return "1";
    }
    return "0";
}

/**判断复查项目是否修改 返回0表示没有修改 返回1表示已修改 */
function CheckFCPageIsUpdate() {
    if (g_fcUpdateFlag == "1") {
        return "1";
    }
    var FCRQ1 = $("#FCRQ").val();
    FCRQ1 = FCRQ1 == null ? "" : FCRQ1;
    FCRQ1 = FCRQ1 == undefined ? "" : FCRQ1;
    var FCRQ2 = $("#FCRQ").attr("data-old");
    FCRQ2 = FCRQ2 == null ? "" : FCRQ2;
    FCRQ2 = FCRQ2 == undefined ? "" : FCRQ2;
    if (FCRQ1 != FCRQ2) {
        return "1";
    }

    var FCYS1 = $("#FCYSText").attr("data-id");
    FCYS1 = FCYS1 == null ? "" : FCYS1;
    FCYS1 = FCYS1 == undefined ? "" : FCYS1;
    var FCYS2 = $("#FCYSText").attr("data-old");
    FCYS2 = FCYS2 == null ? "" : FCYS2;
    FCYS2 = FCYS2 == undefined ? "" : FCYS2;
    if (FCYS1 != FCYS2) {
        return "1";
    }

    var ZYSX1 = $("#ZYSX").val();
    ZYSX1 = ZYSX1 == null ? "" : ZYSX1;
    ZYSX1 = ZYSX1 == undefined ? "" : ZYSX1;
    var ZYSX2 = $("#ZYSX").attr("data-old");
    ZYSX2 = ZYSX2 == null ? "" : ZYSX2;
    ZYSX2 = ZYSX2 == undefined ? "" : ZYSX2;
    if (ZYSX1 != ZYSX2) {
        return "1";
    }

    var FCJY1 = $("#FCJY").val();
    FCJY1 = FCJY1 == null ? "" : FCJY1;
    FCJY1 = FCJY1 == undefined ? "" : FCJY1;
    var FCJY2 = $("#FCJY").attr("data-old");
    FCJY2 = FCJY2 == null ? "" : FCJY2;
    FCJY2 = FCJY2 == undefined ? "" : FCJY2;
    if (FCJY1 != FCJY2) {
        return "1";
    }
    return "0";
}

/**判断“诊断证明书”页是否有数据修改 返回0表示没有修改 返回1表示已修改 */
function CheckZDZMSPageIsUpdate() {
    var WJH1 = $("#WJH").val();
    WJH1 = WJH1 == null ? "" : WJH1;
    WJH1 = WJH1 == undefined ? "" : WJH1;
    var WJH2 = $("#WJH").attr("data-old");
    WJH2 = WJH2 == null ? "" : WJH2;
    WJH2 = WJH2 == undefined ? "" : WJH2;
    if (WJH1 != WJH2) {
        return "1";
    }
    var ZYJCS1 = $("#ZYJCS").val();
    ZYJCS1 = ZYJCS1 == null ? "" : ZYJCS1;
    ZYJCS1 = ZYJCS1 == undefined ? "" : ZYJCS1;

    var ZYJCS2 = $("#ZYJCS2").val();
    ZYJCS2 = ZYJCS2 == null ? "" : ZYJCS2;
    ZYJCS2 = ZYJCS2 == undefined ? "" : ZYJCS2;

    if (ZYJCS1 != ZYJCS2) {
        return "1";
    }

    var LCBX1 = $("#LCBX").val();
    LCBX1 = LCBX1 == null ? "" : LCBX1;
    LCBX1 = LCBX1 == undefined ? "" : LCBX1;
    var LCBX2 = $("#LCBX2").val();
    LCBX2 = LCBX2 == null ? "" : LCBX2;
    LCBX2 = LCBX2 == undefined ? "" : LCBX2;
    if (LCBX1 != LCBX2) {
        return "1";
    }

    var XYSJCJG1 = $("#XYSJCJG").val();
    XYSJCJG1 = XYSJCJG1 == null ? "" : XYSJCJG1;
    XYSJCJG1 = XYSJCJG1 == undefined ? "" : XYSJCJG1;
    var XYSJCJG2 = $("#XYSJCJG2").val();
    XYSJCJG2 = XYSJCJG2 == null ? "" : XYSJCJG2;
    XYSJCJG2 = XYSJCJG2 == undefined ? "" : XYSJCJG2;
    if (XYSJCJG1 != XYSJCJG2) {
        return "1";
    }

    var ZDBZ_1 = $("#ZDYJ1Text").attr("data-id");
    ZDBZ_1 = ZDBZ_1 == null ? "" : ZDBZ_1;
    ZDBZ_1 = ZDBZ_1 == undefined ? "" : ZDBZ_1;
    var ZDBZ_2 = $("#ZDYJ1Text").attr("data-old");
    ZDBZ_2 = ZDBZ_2 == null ? "" : ZDBZ_2;
    ZDBZ_2 = ZDBZ_2 == undefined ? "" : ZDBZ_2;
    if (ZDBZ_1 != ZDBZ_2) {
        return "1";
    }

    var ZDBZ2_1 = $("#ZDYJ2Text").attr("data-id");
    ZDBZ2_1 = ZDBZ2_1 == null ? "" : ZDBZ2_1;
    ZDBZ2_1 = ZDBZ2_1 == undefined ? "" : ZDBZ2_1;
    var ZDBZ2_2 = $("#ZDYJ2Text").attr("data-old");
    ZDBZ2_2 = ZDBZ2_2 == null ? "" : ZDBZ2_2;
    ZDBZ2_2 = ZDBZ2_2 == undefined ? "" : ZDBZ2_2;
    if (ZDBZ2_1 != ZDBZ2_2) {
        return "1";
    }

    var ZDBZ3_1 = $("#ZDYJ3Text").attr("data-id");
    ZDBZ3_1 = ZDBZ3_1 == null ? "" : ZDBZ3_1;
    ZDBZ3_1 = ZDBZ3_1 == undefined ? "" : ZDBZ3_1;
    var ZDBZ3_2 = $("#ZDYJ3Text").attr("data-old");
    ZDBZ3_2 = ZDBZ3_2 == null ? "" : ZDBZ3_2;
    ZDBZ3_2 = ZDBZ3_2 == undefined ? "" : ZDBZ3_2;
    if (ZDBZ3_1 != ZDBZ3_2) {
        return "1";
    }
    return "0";
}


/**判断页面是否有数据修改 返回0表示没有修改 返回“1”表示“基本信息”有修改；返回“2”表示“症状”有修改；返回“3”表示“复查”有修改；返回“4”表示“症状证明书”有修改。 类型编号#提示信息）
//例如：1#“基本信息”有数据未保存，是否保存? */
function checkpjpageisupdate() {
    var flag1 = CheckBaseInfoPageIsUpdate();
    if (flag1 == "1") {
        $("#divHideClose").html("1");
        return false;
    }
    var flag2 = CheckZZPageIsUpdate();
    if (flag2 == "1") {
        $("#divHideClose").html("2");
        return false;
    }
    var flag3 = CheckZYPJPageIsUpdate();
    if (flag3 == "1") {
        $("#divHideClose").html("3");
        return false;
    }
    var flag4 = CheckFCPageIsUpdate();
    if (flag4 == "1") {
        $("#divHideClose").html("4");
        return false;
    }
    var flag5 = CheckZDZMSPageIsUpdate();
    if (flag5 == "1") {
        $("#divHideClose").html("5");
        return false;
    }
}

function ChangeTap(Index) {
    $(".tarNav li").removeClass('active');
    $(".tarNav li").eq(Index).addClass('active');

    //显示 Index 0基本信息；1症状；2职业评价；3复查；4诊断证明书
    $(".conTenBox .jbxxTarBar").addClass("hide");
    $(".conTenBox .zzTarBar").addClass("hide");
    $(".conTenBox .zypjTarBar").addClass("hide");
    $(".conTenBox .fcTarBar").addClass("hide");
    $(".conTenBox .zdzmsTarBar").addClass("hide");
    switch (Index) {
        case "0":
            $(".conTenBox .jbxxTarBar").removeClass("hide");
            $("#ShenHe").show();
            break;
        case "1":
            $(".conTenBox .zzTarBar").removeClass("hide");
            $("#ShenHe").show();
            break;
        case "2":
            $(".conTenBox .zypjTarBar").removeClass("hide");
            $("#ShenHe").hide();
            break;
        case "3":
            $(".conTenBox .fcTarBar").removeClass("hide");
            $("#ShenHe").hide();
            break;
        case "4":
            $(".conTenBox .zdzmsTarBar").removeClass("hide");
            $("#ShenHe").hide();
            break;
    }
}

//选择无时病史其余至灰不可点
function BS_SetGray() {
    //诊断日期
    $("#ZDRQ").val('');
    $("#ZDRQ").attr("disabled", true);
    $(".zdDat").addClass("f0f0");

    //是否痊愈
    $(".SFQY span").each(function () {
        $(this).removeClass("lcRadioFalse").addClass("lcRadioFalseDisabled")
        $(this).removeClass("lcRadioTrue");
        $(this).removeClass("clickClass");
    })
    //诊断单位
    $("#ZDDW").val('');
    $("#ZDDW").attr("disabled", true);
    $(".zddw").addClass("f0f0");
}
function BS_ClearGray() {
    //诊断日期
    $("#ZDRQ").attr("disabled", false);
    $(".zdDat").removeClass("f0f0");
    //是否痊愈
    $(".SFQY").attr("disabled", false);
    $(".SFQY span").each(function () {
        $(this).removeClass("lcRadioFalseDisabled").addClass("lcRadioFalse")
        $(this).addClass("clickClass")
    })
    //诊断单位
    $("#ZDDW").attr("disabled", false);
    $(".zddw").removeClass("f0f0");
}

//【1894】20231010 MRJ 处理点击取消，再点开添加诊断“可选诊断”中已选的诊断找不到问题
//删除数组中指定数据
function RemoveArrItem(arr, item) {
    var removeIndex = -1;
    for (var i = 0; i < arr.length; ++i) {
        if (arr[i] == item) {
            removeIndex = i;
            continue;
        }
    }
    if (removeIndex != -1) {
        arr.splice(removeIndex, 1);
    }
}
function hideAddSuggest() {
    lc.closeModal('#addDiagnos');
    for (var i = 0; i < g_sugDbArr.length; ++i) {
        RemoveArrItem(g_sugArr, g_sugDbArr[i]);
    }
    g_sugDbArr = [];
}

//添加建议 huangl 20241029
function AddJy() {
    $.ajax({
        type: "post",
        url: "InformationAudit.ashx",
        data: {
            "dataType": "GetJYBH"
        },
        dataType: "json",
        async: false,
        success: function (data) {
            $("#JYBH").val("");
            $("#JYMC").val("");
            $("#JYBZ").val("");
            $("#ZHXGR").val("");
            $("#ZHXGRQ").val("");
            if (data.RetCode == "0") {
                showMsgModal(data.RetMsg, "异常提示");
            } else if (data.RetCode == "1") {
                lc.openNoModal("#AddJYModal");
                $("#JYBH").val(data.RetData);
                $("#ZHXGR").val(g_currUserName);
                $("#ZHXGRQ").val(ConvertLongDate(new Date()));
            }
        },
        error: function (XMLHttpRequest, textStatus, errorThrown) {
            showMsgModal("状态：" + textStatus + "<br/>出错提示：" + errorThrown, "页面路由参数错误");
        }
    });
    
} 

//保存建议 huangl 20241029
function SaveJY() {
    var JYBH =$("#JYBH").val();
    var JYMC = $("#JYMC").val();
    var JYBZ = $("#JYBZ").val();
    if (JYBH == "") {
        lc.layMsg("编号不能为空！");
        return;
    }
    if (JYMC=="") {
        lc.layMsg("请输入建议名称！");
        return;
    }
    var param = "{\"BH\":\"" + JYBH + "\",\"MC\":\"" + JYMC + "\",\"BZ\":\"" + JYBZ + "\",\"ZHXGR\":\"" + g_currUserID + "\"}";
    $.ajax({
        type: "post",
        url: "InformationAudit.ashx",
        data: {
            "dataType": "SaveJY",
             "Filter": param
        },
        dataType: "json",
        async: false,
        success: function (data) {
            if (data.RetCode == "0") {
                lc.layMsg(data.RetMsg);
            } else if (data.RetCode == "1") {
                lc.layMsg("保存建议成功");
                lc.closeNoModal("#AddJYModal");
                //获取到已选的建议（所有的 可以编辑和不可以编辑的）
                var YHYSBHStr = "";//建议编号 多个#分隔
                var YHYSNameStr = "";//建议名称 多个#分隔
                var YHYSUpdateFlagStr = "";//建议能否删除标识（0不能删除 1可以删除） 多个#分隔

                YHYSBHStr = $("#AddTJJY").attr("yhysbh");
                YHYSNameStr = $("#AddTJJY").attr("yhysname");
                YHYSUpdateFlagStr = $("#AddTJJY").attr("yhysupdateflag");

                var YHYSArry = [];
                if (YHYSBHStr != "" && YHYSNameStr != "" && YHYSUpdateFlagStr != "" && YHYSBHStr != undefined && YHYSNameStr != undefined && YHYSUpdateFlagStr != undefined) {
                    var BHArry = YHYSBHStr.split('#');
                    var NameArry = YHYSNameStr.split('#');
                    var FlagArry = YHYSUpdateFlagStr.split('#');
                    for (var i = 0; i < BHArry.length; i++) {
                        if (BHArry[i] != "" && NameArry[i] != "" && FlagArry[i] != "") {
                            YHYSArry.push({ BH: BHArry[i], Name: NameArry[i], UpdateFlag: FlagArry[i] });
                        }
                    }
                }

                //获取已选的编号
                var YHYSBHArry = YHYSArry;
                GetJYList("", YHYSBHArry);
            }
        },
        error: function (XMLHttpRequest, textStatus, errorThrown) {
            showMsgModal("状态：" + textStatus + "<br/>出错提示：" + errorThrown, "页面路由参数错误");
        }
    });

}