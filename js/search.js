var searchFunc = function (path, search_id, content_id) {
    'use strict';

    var $input = document.getElementById(search_id);
    var $resultContent = document.getElementById(content_id);
    if (!$input || !$resultContent) {
        return;
    }

    var datas = null;
    var loading = false;
    var loaded = false;

    function escapeRegExp(str) {
        return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    }

    function escapeHtml(str) {
        return String(str)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    function highlightText(text, keywords) {
        var seen = {};
        var uniqueKeywords = [];
        keywords.forEach(function (kw) {
            if (kw && !seen[kw]) {
                seen[kw] = true;
                uniqueKeywords.push(kw);
            }
        });
        if (uniqueKeywords.length === 0) {
            return escapeHtml(text);
        }
        uniqueKeywords.sort(function (a, b) {
            return b.length - a.length;
        });

        var reg = new RegExp(uniqueKeywords.map(escapeRegExp).join('|'), 'gi');
        var result = '';
        var lastIndex = 0;
        var match;
        while ((match = reg.exec(text)) !== null) {
            if (match.index > lastIndex) {
                result += escapeHtml(text.substring(lastIndex, match.index));
            }
            result += '<em class="search-keyword">' + escapeHtml(match[0]) + '</em>';
            lastIndex = reg.lastIndex;
            if (match[0].length === 0) {
                reg.lastIndex++;
            }
        }
        if (lastIndex < text.length) {
            result += escapeHtml(text.substring(lastIndex));
        }
        return result;
    }

    function performSearch() {
        var rawQuery = $input.value.trim();
        $resultContent.innerHTML = '';
        if (rawQuery.length <= 0 || !datas) {
            return;
        }

        var keywords = rawQuery.toLowerCase().split(/[\s\-]+/).filter(function (kw) {
            return kw.length > 0;
        });
        if (keywords.length === 0) {
            return;
        }

        var str = '<ul class="search-result-list">';
        datas.forEach(function (data) {
            var isMatch = true;
            var first_occur = -1;
            var data_title = data.titleLower;
            var data_content = data.contentLower;

            if (data_title !== '' && data_content !== '') {
                keywords.forEach(function (keyword, i) {
                    var index_title = data_title.indexOf(keyword);
                    var index_content = data_content.indexOf(keyword);
                    if (index_title < 0 && index_content < 0) {
                        isMatch = false;
                    } else {
                        if (index_content < 0) {
                            index_content = 0;
                        }
                        if (i === 0) {
                            first_occur = index_content;
                        }
                    }
                });
            } else {
                isMatch = false;
            }

            if (isMatch) {
                str += '<li><a href="' + escapeHtml(data.url) + '" class="search-result-title">' + escapeHtml(data.title) + '</a>';
                var content = data.content;
                if (first_occur >= 0) {
                    var start = first_occur - 20;
                    var end = first_occur + 80;
                    if (start < 0) {
                        start = 0;
                    }
                    if (start === 0) {
                        end = 100;
                    }
                    if (end > content.length) {
                        end = content.length;
                    }
                    var match_content = content.substring(start, end);
                    var highlighted = highlightText(match_content, keywords);
                    str += '<p class="search-result">' + highlighted + '...</p>';
                }
                str += '</li>';
            }
        });
        str += '</ul>';
        $resultContent.innerHTML = str;
    }

    function loadSearchData() {
        if (loaded || loading) {
            return;
        }
        loading = true;
        $.ajax({
            url: path,
            dataType: 'xml',
            success: function (xmlResponse) {
                datas = $('entry', xmlResponse).map(function () {
                    var title = $('title', this).text().trim();
                    var rawContent = $('content', this).text();
                    var plainContent = rawContent.trim().replace(/<[^>]+>/g, '');
                    return {
                        title: title,
                        titleLower: title.toLowerCase(),
                        content: plainContent,
                        contentLower: plainContent.toLowerCase(),
                        url: $('url', this).text().trim()
                    };
                }).get();
                loaded = true;
                loading = false;
                if ($input.value.trim().length > 0) {
                    performSearch();
                }
            },
            error: function () {
                loading = false;
            }
        });
    }

    $input.addEventListener('focus', loadSearchData);
    $input.addEventListener('input', function () {
        if (!loaded) {
            loadSearchData();
            return;
        }
        performSearch();
    });

    $(document).on('click', 'a[href="#searchModal"], #searchIcon', loadSearchData);
};
